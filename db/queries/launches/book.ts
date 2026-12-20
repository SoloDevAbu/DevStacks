import { countFreeLaunchesBooked } from "@/db/queries/launches/availability"
import { db } from "@/db"
import { launches } from "@/db/schema"
import { MAX_FREE_LAUNCHES_PER_WEEK } from "@/constants/launches"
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
}): { launchYear: number; launchWeek: number } => {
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

export const resolveAndValidateLaunchSlot = async ({
  launchYear,
  launchWeek,
  tier,
  requireExplicitSlot = false,
  client = db,
}: {
  launchYear?: number
  launchWeek?: number
  tier?: Tier
  requireExplicitSlot?: boolean
  client?: Pick<typeof db, "select" | "execute">
}): Promise<LaunchSlotResolution> => {
  const target = resolveTargetLaunchWeek({
    launchYear,
    launchWeek,
    requireExplicitSlot,
  })
  const targetYear = target.launchYear
  const targetWeek = target.launchWeek

  const { startDate, endDate } = getISOWeekRange(targetYear, targetWeek)

  // Paid tiers come only from a verified payment; everything else launches free.
  const assignedTier: Tier = tier ?? TIER.FREE

  if (assignedTier === TIER.FREE) {
    await client.execute(
      sql`SELECT pg_advisory_xact_lock(hashtext(${`launch_slot:${targetYear}:${targetWeek}`}))`
    )
    const bookedCount = await countFreeLaunchesBooked(
      targetYear,
      targetWeek,
      client
    )
    if (bookedCount >= MAX_FREE_LAUNCHES_PER_WEEK) {
      throw new LaunchSlotError(
        `Free launch slots for Week ${targetWeek} are full (${MAX_FREE_LAUNCHES_PER_WEEK}/${MAX_FREE_LAUNCHES_PER_WEEK} taken). Please select a later week or upgrade to Premium.`,
        409
      )
    }
  }

  return {
    launchYear: targetYear,
    launchWeek: targetWeek,
    startDate,
    endDate,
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
