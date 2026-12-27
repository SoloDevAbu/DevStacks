import { SUBMISSION_STATUS } from "@/constants/moderation"
import { REVIEW_LEAD_HOURS } from "@/constants/launches"
import { TIER, isPaidTier, type Tier } from "@/constants/plans"
import type { SubmitWeek } from "@/constants/routes"
import type { LaunchWeekSlot } from "@/lib/api/launches"
import {
  formatLaunchStart,
  formatLaunchWeekDisplay,
  getISOWeekRange,
  getUpcomingLaunchWeeks,
} from "@/utils/iso-weeks"
import { resolvePaidLaunchWeek } from "@/utils/launches/paid-week"

export interface ListingSchedule {
  status?: string | null
  launchYear?: number | null
  launchWeek?: number | null
  // The week was only wished for in an unpaid checkout, so nothing is booked.
  awaitingPayment?: boolean
}

// "Jan 11 – 17"
export const formatWeekDates = ({ year, week }: SubmitWeek): string =>
  formatLaunchWeekDisplay(year, week).dateRange

// "It goes live Monday, January 11, 2027 at 00:00 UTC once approved."
export const describeGoLive = (
  { year, week }: SubmitWeek,
  status?: string | null
): string => {
  const condition =
    status === SUBMISSION_STATUS.APPROVED ? "" : " once approved"
  return `It goes live ${formatLaunchStart(year, week)}${condition}.`
}

export const hasWeekStarted = (
  { year, week }: SubmitWeek,
  now: Date = new Date()
): boolean => getISOWeekRange(year, week).startDate <= now

// True when the week may start before the listing's review is done.
export const startsBeforeReview = (
  { year, week }: SubmitWeek,
  now: Date = new Date()
): boolean =>
  getISOWeekRange(year, week).startDate.getTime() - now.getTime() <
  REVIEW_LEAD_HOURS * 60 * 60 * 1000

export const isSameWeek = (
  a: SubmitWeek | null | undefined,
  b: SubmitWeek | null | undefined
): boolean => Boolean(a && b && a.year === b.year && a.week === b.week)

export const getSavedWeek = ({
  launchYear,
  launchWeek,
}: ListingSchedule): SubmitWeek | null =>
  launchYear && launchWeek ? { year: launchYear, week: launchWeek } : null

// Checkout only accepts the weeks the picker lists. A listing can be saved further ahead.
export const isBookableWeek = (
  week: SubmitWeek | null | undefined,
  now?: Date
): week is SubmitWeek =>
  getUpcomingLaunchWeeks(now).some(({ isoYear, isoWeek }) =>
    isSameWeek(week, { year: isoYear, week: isoWeek })
  )

// True for a week too close to book. Weeks beyond the picker's last one aren't closed, only too far.
export const isBookingClosed = (
  { year, week }: SubmitWeek,
  now?: Date
): boolean => {
  const [next] = getUpcomingLaunchWeeks(now, 1)
  return getISOWeekRange(year, week).startDate < next.startDate
}

// The week a listing holds. Unlike a new booking, it stays valid after booking for the week closes.
export const getBookedWeek = (
  listing: ListingSchedule,
  now: Date = new Date()
): SubmitWeek | null => {
  const saved = listing.awaitingPayment ? null : getSavedWeek(listing)
  return saved && !hasWeekStarted(saved, now) ? saved : null
}

export const isFreeWeekFull = (
  weeks:
    | readonly Pick<LaunchWeekSlot, "isoYear" | "isoWeek" | "isFreeFull">[]
    | undefined,
  selected: SubmitWeek | null | undefined
): boolean =>
  weeks?.some(
    ({ isoYear, isoWeek, isFreeFull }) =>
      isFreeFull && isSameWeek(selected, { year: isoYear, week: isoWeek })
  ) ?? false

// The one rule behind the week and plan choices: a week without free spots can't launch on Free.
// A prepaid credit already covers a paid plan.
export const needsPaidPlan = ({
  tier,
  creditTier,
  isFreeFull,
}: {
  tier: Tier | null
  creditTier?: Tier
  isFreeFull: boolean
}): boolean => isFreeFull && !creditTier && !isPaidTier(tier)

export const getTierForWeek = (choice: {
  tier: Tier | null
  creditTier?: Tier
  isFreeFull: boolean
}): Tier | null => (needsPaidPlan(choice) ? TIER.PREMIUM : choice.tier)

// Browser-safe twin of isPubliclyVisible in lib/catalog/visibility.ts, which imports the database
// schema. A live listing keeps its week when it is upgraded.
export const isLiveListing = (
  listing: ListingSchedule,
  now: Date = new Date()
): boolean => {
  const saved = getSavedWeek(listing)
  return (
    listing.status === SUBMISSION_STATUS.APPROVED &&
    (!saved || hasWeekStarted(saved, now))
  )
}

// A maker can move a launch until it is live. A listing that awaits payment has no date to move yet.
export const canChangeLaunchWeek = (
  listing: ListingSchedule,
  now?: Date
): boolean =>
  !listing.awaitingPayment &&
  listing.status !== SUBMISSION_STATUS.REJECTED &&
  getSavedWeek(listing) !== null &&
  !isLiveListing(listing, now)

// The week a listing that isn't live will get if it is paid for now. It follows the payment
// webhook, so buyers can be told before they pay. A week too far ahead for checkout to accept
// becomes the next upcoming one, but a booked week whose booking has closed is kept.
export const getPaidLaunchWeek = ({
  wanted,
  saved,
  booked = null,
  now = new Date(),
}: {
  wanted?: SubmitWeek | null
  saved?: SubmitWeek | null
  booked?: SubmitWeek | null
  now?: Date
}): SubmitWeek => {
  const moved = resolvePaidLaunchWeek({
    requested: wanted ?? null,
    saved,
    isPublic: false,
    now,
  })
  const target = moved ? { year: moved.isoYear, week: moved.isoWeek } : saved
  const keepsBookedWeek =
    booked && isSameWeek(target, booked) && isBookingClosed(booked, now)
  if (keepsBookedWeek) return booked
  if (isBookableWeek(target, now)) return target

  const [next] = getUpcomingLaunchWeeks(now, 1)
  return { year: next.isoYear, week: next.isoWeek }
}

export type PaymentWeekReason = "live" | "started" | "moves" | "keeps"

// What paying now does to the week of a listing that already exists.
export const getPaymentWeek = ({
  wanted,
  listing,
  now = new Date(),
}: {
  wanted?: SubmitWeek | null
  listing: ListingSchedule
  now?: Date
}): { week: SubmitWeek | null; reason: PaymentWeekReason } => {
  if (isLiveListing(listing, now)) return { week: null, reason: "live" }

  const saved = getSavedWeek(listing)
  const choice = wanted ?? saved
  const week = getPaidLaunchWeek({
    wanted,
    saved,
    booked: getBookedWeek(listing, now),
    now,
  })
  if (choice && hasWeekStarted(choice, now)) return { week, reason: "started" }
  return { week, reason: isSameWeek(saved, week) ? "keeps" : "moves" }
}
