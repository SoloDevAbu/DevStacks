import { SUBMISSION_STATUS } from "@/constants/moderation"
import { SOONER_OFFER_MIN_LEAD_HOURS } from "@/constants/launches"
import { isPaidTier } from "@/constants/plans"
import type { SubmitWeek } from "@/constants/routes"
import type { LaunchWeekSlot } from "@/lib/api/launches"
import { getISOWeekRange, getUpcomingLaunchWeeks } from "@/utils/iso-weeks"
import {
  getSavedWeek,
  hasWeekStarted,
  isFreeWeekFull,
  type ListingSchedule,
} from "@/utils/launches/week-choice"

export interface OfferListing extends ListingSchedule {
  tier?: string | null
  isDeleted?: boolean | null
}

type WeekSlots = readonly Pick<
  LaunchWeekSlot,
  "isoYear" | "isoWeek" | "isFreeFull"
>[]

const MIN_LEAD_MS = SOONER_OFFER_MIN_LEAD_HOURS * 60 * 60 * 1000

// The booked week of a listing that could still launch sooner by paying. A booked week in the
// future also means the listing isn't live.
const getMovableWeek = (
  listing: OfferListing,
  now: Date
): SubmitWeek | null => {
  if (
    isPaidTier(listing.tier) ||
    listing.isDeleted ||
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
    .filter(
      ({ startDate }) =>
        startDate < bookedStart &&
        startDate.getTime() - now.getTime() >= MIN_LEAD_MS
    )
    .map(({ isoYear, isoWeek }) => ({ year: isoYear, week: isoWeek }))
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
