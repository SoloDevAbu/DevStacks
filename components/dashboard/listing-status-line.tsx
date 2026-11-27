import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ReviewNotePoints } from "@/components/shared/review-note-points"
import { LISTING_STATUS_MESSAGE, SUBMISSION_STATUS } from "@/constants/moderation"
import { listingStatusLine } from "@/utils/dashboard/styles"
import type { ListingRevisionSummary } from "@/db/queries/revisions"

export interface ListingStatusSource extends ListingRevisionSummary {
  status?: string | null
  reviewNote: string | null
  goesLiveAt: string | null
}

type Tone = "rejected" | "pending" | "scheduled"

const describe = (listing: ListingStatusSource) => {
  if (listing.status === SUBMISSION_STATUS.REJECTED) {
    return {
      tone: "rejected" as Tone,
      message: LISTING_STATUS_MESSAGE.REJECTED,
      note: listing.reviewNote,
      cta: LISTING_STATUS_MESSAGE.FIX_AND_RESUBMIT,
    }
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
}: {
  listing: ListingStatusSource
  editHref: string
}) => {
  const state = describe(listing)
  if (!state) return null

  return (
    <div role="status" className={listingStatusLine(state.tone)}>
      <p className="font-medium">{state.message}</p>
      {state.note && <ReviewNotePoints note={state.note} />}
      {state.cta && (
        <Button size="sm" className="self-start text-xs" render={<Link href={editHref} />}>
          {state.cta}
        </Button>
      )}
    </div>
  )
}
