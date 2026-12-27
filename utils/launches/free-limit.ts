import {
  LAUNCH_HORIZON_WEEKS,
  MAX_FREE_LAUNCHES_WAITING,
} from "@/constants/launches"
import { PLANS, TIER, type Tier } from "@/constants/plans"
import type { SubmitWeek } from "@/constants/routes"
import type { LaunchWeekSlot } from "@/lib/api/launches"
import { getISOWeek } from "@/utils/iso-weeks"
import { formatWeekDates, hasEnoughLead } from "@/utils/launches/week-choice"

export interface FreeLaunchLimit {
  waiting: number
  isAtLimit: boolean
  // The week whose start brings the maker back under the limit. Null below the limit.
  opensInWeek: SubmitWeek | null
}

// `waiting` holds the start dates of the maker's waiting free launches, earliest first.
export const getFreeLaunchLimit = (
  waiting: readonly Date[]
): FreeLaunchLimit => {
  const opensAt = waiting.at(-MAX_FREE_LAUNCHES_WAITING)
  const week = opensAt ? getISOWeek(opensAt) : null
  return {
    waiting: waiting.length,
    isAtLimit: week !== null,
    opensInWeek: week && { year: week.isoYear, week: week.isoWeek },
  }
}

type WeekSlots = readonly Pick<
  LaunchWeekSlot,
  "isoYear" | "isoWeek" | "isFreeFull"
>[]

export interface EarliestWeeks {
  free: SubmitWeek | null
  paid: SubmitWeek | null
}

// The dates shown side by side. Both skip a week that starts too soon to be reviewed, unless it is the
// only free one left.
export const getEarliestWeeks = (
  weeks: WeekSlots,
  now: Date = new Date()
): EarliestWeeks => {
  const all = weeks.map(({ isoYear, isoWeek, isFreeFull }) => ({
    week: { year: isoYear, week: isoWeek },
    isFreeFull,
  }))
  const reviewable = all.filter(({ week }) => hasEnoughLead(week, now))
  const isFree = ({ isFreeFull }: { isFreeFull: boolean }) => !isFreeFull
  return {
    free: (reviewable.find(isFree) ?? all.find(isFree))?.week ?? null,
    paid: reviewable[0]?.week ?? null,
  }
}

// Why a free launch can't be booked now, with what the maker can do instead. Null when it can.
export const getFreeBlockNote = ({
  limit,
  earliest,
}: {
  limit?: FreeLaunchLimit
  earliest: EarliestWeeks | null
}): string | null => {
  const { name, price } = PLANS[TIER.PREMIUM]
  const paidOffer = earliest?.paid
    ? `Launch this one ${formatWeekDates(earliest.paid)} with ${name} for ${price}`
    : `Launch this one with ${name} for ${price}`

  if (limit?.isAtLimit && limit.opensInWeek) {
    return `You have ${limit.waiting} free launches waiting, and the limit is ${MAX_FREE_LAUNCHES_WAITING}. ${paidOffer}, or add it free once your ${formatWeekDates(limit.opensInWeek)} launch goes live.`
  }
  if (earliest && !earliest.free) {
    return `All free spots for the next ${LAUNCH_HORIZON_WEEKS} weeks are taken. ${paidOffer}, or come back on Monday, when a new week opens.`
  }
  return null
}

export const describeEarliestLaunch = (
  tier: Tier,
  { free, paid }: EarliestWeeks
): string => {
  if (tier !== TIER.FREE) {
    return paid ? `Launch as early as ${formatWeekDates(paid)}` : ""
  }
  return free
    ? `Next free week: ${formatWeekDates(free)}`
    : "Free weeks are full"
}
