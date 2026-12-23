import {
  getCachedUpcomingLaunchesSnapshot,
  type UpcomingLaunchWeek,
} from "@/db/queries/launches/upcoming"
import { PAID_WEEK_CHOICE, PLANS, TIER } from "@/constants/plans"
import { listNames } from "@/utils/text"

const DECEMBER_MONTH_INDEX = 11
// Only future weeks can be booked, so December closes when its last launch week starts.
const LAST_DECEMBER_WEEK_START_UTC = Date.UTC(2026, 11, 28)

export interface DecemberFreeSlotCallout {
  lead: string
  availability: string
}

const formatWeekPhrase = (weeks: number[]) =>
  weeks.length === 1
    ? `week ${weeks[0]}`
    : `week ${listNames(weeks.map(String))}`

export type DecemberSlotWeek = Pick<
  UpcomingLaunchWeek,
  "isoWeek" | "startDate" | "freeSlotsRemaining"
>

const isDecember2026Week = ({ startDate }: DecemberSlotWeek) => {
  const start = new Date(startDate)
  return (
    start.getUTCFullYear() === 2026 &&
    start.getUTCMonth() === DECEMBER_MONTH_INDEX
  )
}

export const buildDecemberFreeSlotCallout = (
  slotWeeks: readonly DecemberSlotWeek[] | null,
  now: Date
): DecemberFreeSlotCallout | null => {
  if (now.getTime() >= LAST_DECEMBER_WEEK_START_UTC) {
    return null
  }

  const lead =
    "Uneed's free line gives you a launch date at least 50 days out."

  if (!slotWeeks) {
    return {
      lead,
      availability:
        "If you want a free launch in December, check LaunchNests' upcoming schedule for open free slots.",
    }
  }

  const decemberWeeks = slotWeeks.filter(isDecember2026Week)
  if (decemberWeeks.length === 0) return null

  const openDecemberWeeks = decemberWeeks.filter(
    (week) => week.freeSlotsRemaining > 0
  )

  if (openDecemberWeeks.length === 0) {
    return {
      lead,
      availability:
        `December free slots on LaunchNests are currently full — check the upcoming schedule for the next open week or choose ${PAID_WEEK_CHOICE} on Premium (${PLANS[TIER.PREMIUM].price}).`,
    }
  }

  const weekNumbers = openDecemberWeeks.map((week) => week.isoWeek)
  const slotSummary = openDecemberWeeks
    .map(
      (week) =>
        `week ${week.isoWeek}: ${week.freeSlotsRemaining} free ${week.freeSlotsRemaining === 1 ? "slot" : "slots"} left`
    )
    .join(", ")

  return {
    lead,
    availability: `If you want a free launch in December, LaunchNests has open free slots in ${formatWeekPhrase(weekNumbers)} (${slotSummary}).`,
  }
}

export const getDecemberFreeSlotCallout = async (
  now: Date = new Date()
): Promise<DecemberFreeSlotCallout | null> => {
  if (now.getTime() >= LAST_DECEMBER_WEEK_START_UTC) return null

  const snapshot = await getCachedUpcomingLaunchesSnapshot().catch(() => null)
  return buildDecemberFreeSlotCallout(snapshot?.slotWeeks ?? null, now)
}
