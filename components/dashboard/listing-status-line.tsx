import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ReviewNotePoints } from "@/components/shared/review-note-points"
import { LISTING_STATUS_MESSAGE, SUBMISSION_STATUS } from "@/constants/moderation"
import { PLANS, TIER } from "@/constants/plans"
import type { SubmitWeek } from "@/constants/routes"
import {
  listingStatusLine,
  listingStatusLineButton,
} from "@/utils/dashboard/styles"
import {
  canChangeLaunchWeek,
  formatWeekDates,
} from "@/utils/launches/week-choice"
import type { ListingRevisionSummary } from "@/db/queries/revisions"

export interface ListingStatusSource extends ListingRevisionSummary {
  status?: string | null
  reviewNote: string | null
  goesLiveAt: string | null
  awaitingPayment: boolean
  soonerWeek: SubmitWeek | null
  launchYear: number | null
  launchWeek: number | null
}

const offerPlan = PLANS[TIER.PREMIUM]

type Tone = "rejected" | "pending" | "scheduled"

const isPayable = ({ awaitingPayment, status }: ListingStatusSource) =>
  awaitingPayment && status === SUBMISSION_STATUS.PENDING

const describe = (listing: ListingStatusSource) => {
  if (listing.status === SUBMISSION_STATUS.REJECTED) {
    return {
      tone: "rejected" as Tone,
      message: LISTING_STATUS_MESSAGE.REJECTED,
      note: listing.reviewNote,
      cta: LISTING_STATUS_MESSAGE.FIX_AND_RESUBMIT,
    }
  }
  if (isPayable(listing)) {
    return { tone: "pending" as Tone, message: LISTING_STATUS_MESSAGE.AWAITING_PAYMENT }
  }
  if (listing.status === SUBMISSION_STATUS.PENDING) {
    const booked = listing.goesLiveAt
      ? ` ${LISTING_STATUS_MESSAGE.PENDING_SCHEDULED} ${listing.goesLiveAt} once approved.`
      : ""
    return { tone: "pending" as Tone, message: `${LISTING_STATUS_MESSAGE.PENDING}${booked}` }
  }
  if (listing.hasPendingEdit) {
    return { tone: "pending" as Tone, message: LISTING_STATUS_MESSAGE.PENDING_EDIT }
  }
  if (listing.rejectedEditNote) {
    return {
      tone: "rejected" as Tone,
      message: LISTING_STATUS_MESSAGE.REJECTED_EDIT,
      note: listing.rejectedEditNote,
      cta: LISTING_STATUS_MESSAGE.EDIT_AGAIN,
    }
  }
  if (listing.goesLiveAt) {
    return {
      tone: "scheduled" as Tone,
      message: `${LISTING_STATUS_MESSAGE.SCHEDULED} ${listing.goesLiveAt}.`,
    }
  }
  return null
}

// One line per dashboard row that mirrors what the moderation emails told the maker.
export const ListingStatusLine = ({
  listing,
  editHref,
  onLaunchSooner,
  onCompletePayment,
  onChangeWeek,
}: {
  listing: ListingStatusSource
  editHref: string
  onLaunchSooner: () => void
  onCompletePayment: () => void
  onChangeWeek: () => void
}) => {
  const state = describe(listing)
  if (!state) return null

  return (
    <div role="status" className={listingStatusLine(state.tone)}>
      <p className="font-medium">{state.message}</p>
      {state.note && <ReviewNotePoints note={state.note} />}
      {state.cta && (
        <Button size="sm" className={listingStatusLineButton} render={<Link href={editHref} />}>
          {state.cta}
        </Button>
      )}
      {isPayable(listing) && (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            className={listingStatusLineButton}
            onClick={onCompletePayment}
          >
            Complete payment
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className={listingStatusLineButton}
            onClick={onChangeWeek}
          >
            Pick a free week
          </Button>
        </div>
      )}
      {listing.soonerWeek && (
        <p>
          {`You can launch sooner: free spots for ${formatWeekDates(listing.soonerWeek)} are full, but ${offerPlan.name} (${offerPlan.price} ${offerPlan.period}) can still book that week.`}
        </p>
      )}
      {canChangeLaunchWeek(listing) && (
        <div className="flex flex-wrap gap-2">
          {listing.soonerWeek && (
            <Button
              type="button"
              size="sm"
              className={listingStatusLineButton}
              onClick={onLaunchSooner}
            >
              Launch {formatWeekDates(listing.soonerWeek)}
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            className={listingStatusLineButton}
            onClick={onChangeWeek}
          >
            Change launch week
          </Button>
        </div>
      )}
    </div>
  )
}
