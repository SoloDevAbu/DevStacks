import { countFreeLaunchesBooked } from "@/db/queries/launches/availability"
import { db } from "@/db"
import { launches } from "@/db/schema"
import {
  CHECKOUT_FALLBACK_HORIZON_WEEKS,
  MAX_FREE_LAUNCHES_PER_WEEK,
} from "@/constants/launches"
import { getISOWeekRange, getUpcomingLaunchWeeks } from "@/utils/iso-weeks"
import { TIER, type Tier } from "@/constants/plans"
import { sql } from "drizzle-orm"

export interface LaunchSlotResolution {
  launchYear: number
  launchWeek: number
  startDate: Date
  endDate: Date
  tier: Tier
}

interface TargetWeek {
  launchYear: number
  launchWeek: number
}

export class LaunchSlotError extends Error {
  readonly status: 400 | 409

  constructor(message: string, status: 400 | 409 = 400) {
    super(message)
    this.name = "LaunchSlotError"
    this.status = status
  }
}

export const resolveTargetLaunchWeek = ({
  launchYear,
  launchWeek,
  requireExplicitSlot = false,
  now,
}: {
  launchYear?: number
  launchWeek?: number
  requireExplicitSlot?: boolean
  now?: Date
}): TargetWeek => {
  const upcomingWeeks = getUpcomingLaunchWeeks(now)

  if (!launchYear || !launchWeek) {
    if (requireExplicitSlot) {
      throw new LaunchSlotError("Please select a launch week.", 400)
    }
    const nextWeek = upcomingWeeks[0]
    return { launchYear: nextWeek.isoYear, launchWeek: nextWeek.isoWeek }
  }

  const isValidUpcoming = upcomingWeeks.some(
    (w) => w.isoYear === launchYear && w.isoWeek === launchWeek
  )
  if (!isValidUpcoming) {
    throw new LaunchSlotError(
      "Selected launch week is not available for scheduling. Please choose an upcoming week.",
      400
    )
  }

  return { launchYear, launchWeek }
}

type SlotClient = Pick<typeof db, "select" | "execute">

// The lock is held until the surrounding transaction ends, so the count stays true for the insert.
const lockWeekAndCheckFreeSpot = async (
  { launchYear, launchWeek }: TargetWeek,
  client: SlotClient
): Promise<boolean> => {
  await client.execute(
    sql`SELECT pg_advisory_xact_lock(hashtext(${`launch_slot:${launchYear}:${launchWeek}`}))`
  )
  const bookedCount = await countFreeLaunchesBooked(
    launchYear,
    launchWeek,
    client
  )
  return bookedCount < MAX_FREE_LAUNCHES_PER_WEEK
}

const getWeeksAfter = (
  { launchYear, launchWeek }: TargetWeek,
  now?: Date
): TargetWeek[] => {
  const { startDate } = getISOWeekRange(launchYear, launchWeek)
  return getUpcomingLaunchWeeks(now, CHECKOUT_FALLBACK_HORIZON_WEEKS)
    .filter((week) => week.startDate > startDate)
    .map(({ isoYear, isoWeek }) => ({
      launchYear: isoYear,
      launchWeek: isoWeek,
    }))
}

// Weeks are locked in date order, so two requests walking forward cannot deadlock.
const findOpenFreeWeek = async (
  weeks: readonly TargetWeek[],
  client: SlotClient
): Promise<TargetWeek | null> => {
  for (const week of weeks) {
    if (await lockWeekAndCheckFreeSpot(week, client)) return week
  }
  return null
}

export const resolveAndValidateLaunchSlot = async ({
  launchYear,
  launchWeek,
  tier,
  requireExplicitSlot = false,
  fallbackToOpenWeek = false,
  now,
  client = db,
}: {
  launchYear?: number
  launchWeek?: number
  tier?: Tier
  requireExplicitSlot?: boolean
  fallbackToOpenWeek?: boolean
  now?: Date
  client?: SlotClient
}): Promise<LaunchSlotResolution> => {
  const target = resolveTargetLaunchWeek({
    launchYear,
    launchWeek,
    requireExplicitSlot,
    now,
  })

  // Paid tiers come only from a verified payment; everything else launches free.
  const assignedTier: Tier = tier ?? TIER.FREE

  const candidates = fallbackToOpenWeek
    ? [target, ...getWeeksAfter(target, now)]
    : [target]
  const booked =
    assignedTier === TIER.FREE
      ? await findOpenFreeWeek(candidates, client)
      : target

  if (!booked) {
    throw new LaunchSlotError(
      `Free launch slots for Week ${target.launchWeek} are full (${MAX_FREE_LAUNCHES_PER_WEEK}/${MAX_FREE_LAUNCHES_PER_WEEK} taken). Please select a later week or upgrade to Premium.`,
      409
    )
  }

  return {
    ...booked,
    ...getISOWeekRange(booked.launchYear, booked.launchWeek),
    tier: assignedTier,
  }
}

export const recordLaunchEntry = async ({
  toolId,
  productId,
  submitterId,
  itemType,
  slot,
  client = db,
}: {
  toolId?: string
  productId?: string
  submitterId: string
  itemType: "tool" | "product"
  slot: LaunchSlotResolution
  client?: Pick<typeof db, "insert">
}) => {
  const [entry] = await client
    .insert(launches)
    .values({
      toolId: toolId ?? null,
      productId: productId ?? null,
      submitterId,
      itemType,
      isoYear: slot.launchYear,
      isoWeek: slot.launchWeek,
      startDate: slot.startDate,
      endDate: slot.endDate,
      tier: slot.tier,
      status: "pending",
      launchStatus: "scheduled",
    })
    .returning()

  return entry
}
