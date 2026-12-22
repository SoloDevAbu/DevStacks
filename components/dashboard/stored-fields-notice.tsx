"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { SUBMISSION_STATUS } from "@/constants/moderation"
import { isPaidTier } from "@/constants/plans"
import { useHasMounted } from "@/hooks/shared/use-has-mounted"
import { useApplyPremiumFields } from "@/hooks/submit/use-apply-premium-fields"
import type { EditedListing } from "@/lib/api/listing-update"
import {
  clearPendingLaunch,
  readPendingLaunch,
} from "@/utils/submit/pending-launch"
import type { PremiumFields } from "@/utils/submit/premium-fields"
import { listingStatusLine } from "@/utils/dashboard/styles"

interface StoredFieldsNoticeProps {
  listing: EditedListing
  onApplied: (restored: PremiumFields) => void
}

// A buyer who never came back from the payment page still has their paid-only fields in this browser.
export const StoredFieldsNotice = ({
  listing: { id, tier, status },
  onApplied,
}: StoredFieldsNoticeProps) => {
  const hasMounted = useHasMounted()
  // Any edit resubmits a rejected listing, so its fields wait until the maker has done that.
  const canRestore = isPaidTier(tier) && status !== SUBMISSION_STATUS.REJECTED
  const stored = useMemo(
    () => (hasMounted && canRestore ? readPendingLaunch(id) : null),
    [hasMounted, canRestore, id]
  )
  const [isDiscarded, setIsDiscarded] = useState(false)
  const { mutate, isPending, isError, isSuccess, data } =
    useApplyPremiumFields()

  if (!stored || isDiscarded) return null

  if (isSuccess) {
    return (
      <p role="status" className={listingStatusLine("scheduled")}>
        {data.revisionPending
          ? "Sent for review. Your live listing changes once they're approved."
          : "Your launch form details are on this listing."}
      </p>
    )
  }

  const discard = () => {
    clearPendingLaunch(id)
    setIsDiscarded(true)
  }

  return (
    <div role="status" className={listingStatusLine("pending")}>
      <p className="font-medium">
        {isError
          ? "Those details couldn't be added. Your copy is still in this browser."
          : "This browser still has FAQs, screenshots or SEO fields from your launch form. Adding them fills only what is empty on this listing."}
      </p>
      <div className="flex gap-2">
        <Button
          type="button"
          disabled={isPending}
          onClick={() =>
            mutate(stored, {
              onSuccess: ({ restored }) => onApplied(restored),
            })
          }
        >
          {isPending && <Spinner className="size-3.5" />}
          {isError ? "Try again" : "Add them"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={discard}
        >
          Discard
        </Button>
      </div>
    </div>
  )
}
