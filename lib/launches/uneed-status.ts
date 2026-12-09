import { getCachedUpcomingLaunchesSnapshot } from "@/db/queries/launches/upcoming"
import { PLANS, TIER } from "@/constants/plans"
import { listNames } from "@/utils/text"

const DECEMBER_MONTH_INDEX = 11
const JANUARY_FIRST_2027_UTC = Date.UTC(2027, 0, 1)

export interface DecemberFreeSlotCallout {
  lead: string
  availability: string
}

const formatWeekPhrase = (weeks: number[]) =>
  weeks.length === 1
    ? `week ${weeks[0]}`
    : `week ${listNames(weeks.map(String))}`

export const getDecemberFreeSlotCallout = async (
  now: Date = new Date()
): Promise<DecemberFreeSlotCallout | null> => {
  if (now.getTime() >= JANUARY_FIRST_2027_UTC) {
    return null
  }

  const snapshot = await getCachedUpcomingLaunchesSnapshot().catch(() => null)
  const lead =
    "Uneed's free line is paused until January 1 (Pro members excepted)."

  if (!snapshot) {
    return {
      lead,
      availability:
        "If you want a free launch in December, check LaunchNests' upcoming schedule for open free slots.",
    }
  }

  const openDecemberWeeks = snapshot.slotWeeks.filter((week) => {
    const start = new Date(week.startDate)
    return (
      start.getUTCFullYear() === 2026 &&
      start.getUTCMonth() === DECEMBER_MONTH_INDEX &&
      week.freeSlotsRemaining > 0
    )
  })

  if (openDecemberWeeks.length === 0) {
    return {
      lead,
      availability:
        `December free slots on LaunchNests are currently full — check the upcoming schedule for the next open week or choose any week on Premium (${PLANS[TIER.PREMIUM].price}).`,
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
