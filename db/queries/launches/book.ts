import {
  countFreeLaunchesBooked,
  getWaitingFreeLaunchDates,
} from "@/db/queries/launches/availability"
import { db } from "@/db"
import { launches } from "@/db/schema"
import {
  LAUNCH_STATUS,
  MAX_FREE_LAUNCHES_PER_WEEK,
  MAX_FREE_LAUNCHES_WAITING,
  type LaunchStatus,
} from "@/constants/launches"
import { getISOWeekRange, getUpcomingLaunchWeeks } from "@/utils/iso-weeks"
import { PLANS, TIER, type Tier } from "@/constants/plans"
import { sql } from "drizzle-orm"

export interface LaunchSlotResolution {
  launchYear: number
  launchWeek: number
  startDate: Date
  endDate: Date
  tier: Tier
  launchStatus: LaunchStatus
}

interface TargetWeek {
  launchYear: number
  launchWeek: number
}

export class LaunchSlotError extends Error {
  readonly status: 400 | 403 | 404 | 409

  constructor(message: string, status: 400 | 403 | 404 | 409 = 400) {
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

// The lock makes a maker's simultaneous submissions wait for each other, so they can't pass together.
const lockMakerAndCheckLimit = async (
  submitterId: string,
  client: SlotClient,
  now?: Date
): Promise<void> => {
  await client.execute(
    sql`SELECT pg_advisory_xact_lock(hashtext(${`free_launches:${submitterId}`}))`
  )
  const waiting = await getWaitingFreeLaunchDates(submitterId, client, now)
  if (waiting.length < MAX_FREE_LAUNCHES_WAITING) return
  const { name, price } = PLANS[TIER.PREMIUM]
  throw new LaunchSlotError(
    `You have ${waiting.length} free launches waiting, and the limit is ${MAX_FREE_LAUNCHES_WAITING}. Launch this one with ${name} for ${price}, or add it free after one of them goes live.`,
    409
  )
}

export const resolveAndValidateLaunchSlot = async ({
  launchYear,
  launchWeek,
  submitterId,
  tier,
  requireExplicitSlot = false,
  awaitsPayment = false,
  isAlreadyWaiting = false,
  now,
  client = db,
}: {
  launchYear?: number
  launchWeek?: number
  submitterId: string
  tier?: Tier
  requireExplicitSlot?: boolean
  // The maker is about to pay, so the week is noted without taking a free spot in it.
  awaitsPayment?: boolean
  // The launch already counts towards its maker's limit, so moving it can't exceed that.
  isAlreadyWaiting?: boolean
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
  const isFree = assignedTier === TIER.FREE

  if (isFree && !awaitsPayment) {
    if (!isAlreadyWaiting) {
      await lockMakerAndCheckLimit(submitterId, client, now)
    }
    if (!(await lockWeekAndCheckFreeSpot(target, client))) {
      throw new LaunchSlotError(
        `Free launch slots for Week ${target.launchWeek} are full (${MAX_FREE_LAUNCHES_PER_WEEK}/${MAX_FREE_LAUNCHES_PER_WEEK} taken). Please select a later week or upgrade to Premium.`,
        409
      )
    }
  }

  return {
    ...target,
    ...getISOWeekRange(target.launchYear, target.launchWeek),
    tier: assignedTier,
    launchStatus:
      isFree && awaitsPayment
        ? LAUNCH_STATUS.CANCELLED
        : LAUNCH_STATUS.SCHEDULED,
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
      launchStatus: slot.launchStatus,
    })
    .returning()

  return entry
}
