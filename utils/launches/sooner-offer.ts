import { SUBMISSION_STATUS } from "@/constants/moderation"
import { isPaidTier } from "@/constants/plans"
import type { SubmitWeek } from "@/constants/routes"
import type { LaunchWeekSlot } from "@/lib/api/launches"
import { getISOWeekRange, getUpcomingLaunchWeeks } from "@/utils/iso-weeks"
import {
  getSavedWeek,
  hasEnoughLead,
  hasWeekStarted,
  isFreeWeekFull,
  type ListingSchedule,
} from "@/utils/launches/week-choice"

export interface OfferListing extends ListingSchedule {
  tier?: string | null
  isDeleted?: boolean | null
  awaitingPayment?: boolean
}

type WeekSlots = readonly Pick<
  LaunchWeekSlot,
  "isoYear" | "isoWeek" | "isFreeFull"
>[]

// The booked week of a listing that could still launch sooner by paying. A booked week in the
// future also means the listing isn't live.
const getMovableWeek = (
  listing: OfferListing,
  now: Date
): SubmitWeek | null => {
  if (
    isPaidTier(listing.tier) ||
    listing.isDeleted ||
    listing.awaitingPayment ||
    listing.status === SUBMISSION_STATUS.REJECTED
  ) {
    return null
  }
  const booked = getSavedWeek(listing)
  return booked && !hasWeekStarted(booked, now) ? booked : null
}

// Every week worth checking for an offer, earliest first. Empty means availability isn't needed.
export const getSoonerWeeks = (
  listing: OfferListing,
  now: Date = new Date()
): SubmitWeek[] => {
  const booked = getMovableWeek(listing, now)
  if (!booked) return []
  const bookedStart = getISOWeekRange(booked.year, booked.week).startDate
  return getUpcomingLaunchWeeks(now)
    .filter(({ startDate }) => startDate < bookedStart)
    .map(({ isoYear, isoWeek }) => ({ year: isoYear, week: isoWeek }))
    .filter((week) => hasEnoughLead(week, now))
}

// The one rule behind every "launch sooner" offer: the earliest week before the booked one that a
// paid plan can book and a free launch can't. A week with free spots left is never offered for money.
export const getSoonerOffer = ({
  listing,
  weeks,
  now = new Date(),
}: {
  listing: OfferListing
  weeks: WeekSlots | undefined
  now?: Date
}): SubmitWeek | null =>
  getSoonerWeeks(listing, now).find((week) => isFreeWeekFull(weeks, week)) ??
  null
