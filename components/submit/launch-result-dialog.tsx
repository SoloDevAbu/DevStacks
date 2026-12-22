"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { PLANS, isPaidTier } from "@/constants/plans"
import { LAUNCH_FUNNEL_PLACE } from "@/constants/launches"
import {
  ROUTES,
  SUBMIT_LAUNCH_PARAMS,
  parseWeekParam,
  type SubmitWeek,
} from "@/constants/routes"
import { useCheckout } from "@/hooks/payments/use-checkout"
import { useApplyPremiumFields } from "@/hooks/submit/use-apply-premium-fields"
import {
  hasReachedTier,
  useLaunchedListing,
} from "@/hooks/submit/use-launched-listing"
import { trackLaunchFunnel } from "@/lib/analytics/events"
import { getCheckoutReturnStatus } from "@/utils/checkout-status"
import {
  readPendingLaunch,
  savePendingLaunch,
  type PendingLaunch,
} from "@/utils/submit/pending-launch"
import { buildListingCheckout } from "@/utils/submit/listing-checkout"
import {
  formatWeekDates,
  getPaymentWeek,
  getSavedWeek,
  type PaymentWeekReason,
} from "@/utils/launches/week-choice"
import { launchChoiceNote, scheduleModalContainer } from "@/utils/styles"

interface LaunchResultDialogProps {
  onShowBadge: (launch: PendingLaunch) => void
}

const describePaymentWeek = ({
  reason,
  week,
  wanted,
  saved,
  planName,
}: {
  reason: PaymentWeekReason
  week: SubmitWeek | null
  wanted: SubmitWeek | null
  saved: SubmitWeek | null
  planName: string
}): string => {
  if (!week || reason === "live") {
    return `Your listing is already live. Paying switches it to ${planName}, and its launch week stays the same.`
  }
  const dates = formatWeekDates(week)
  const startedWeek = wanted ?? saved
  if (reason === "started" && startedWeek) {
    return `${formatWeekDates(startedWeek)} has already started. If you pay now, you launch ${dates} instead.`
  }
  if (reason === "moves" && saved) {
    const choice = wanted ? `You picked ${dates}. ` : ""
    return `${choice}The free launch is saved for ${formatWeekDates(saved)} instead, and paying moves it to ${dates}.`
  }
  return `Paying switches it to ${planName} and you launch ${dates}.`
}

// Shown on /submit when an in-flow listing checkout returns or is abandoned. The listing already
// exists as a Free launch; a successful payment upgrades it through the webhook.
export const LaunchResultDialog = ({
  onShowBadge,
}: LaunchResultDialogProps) => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const itemId = searchParams.get(SUBMIT_LAUNCH_PARAMS.ID) ?? ""
  const itemType = searchParams.get(SUBMIT_LAUNCH_PARAMS.TYPE)
  const tierParam = searchParams.get(SUBMIT_LAUNCH_PARAMS.TIER)
  const tier = isPaidTier(tierParam) ? tierParam : undefined
  const hasPaid = getCheckoutReturnStatus(searchParams) === "succeeded"

  const [pending] = useState(() => readPendingLaunch(itemId))
  const checkout = useCheckout()
  const {
    mutate: applyPremiumFields,
    isPending: isApplyingFields,
    isError: hasFieldsError,
  } = useApplyPremiumFields()
  const hasApplied = useRef(false)

  // Saving the stored fields already checks the plan until it is active.
  const {
    data: listing,
    refetch: refreshListing,
    isFetching,
  } = useLaunchedListing({
    itemId,
    awaitTier: hasPaid && !pending ? tier : undefined,
  })
  const isPlanActive = tier !== undefined && hasReachedTier(listing, tier)
  const isSucceeded = hasPaid || isPlanActive

  useEffect(() => {
    if (!isSucceeded || !pending || hasApplied.current) return
    hasApplied.current = true
    applyPremiumFields(pending)
  }, [isSucceeded, pending, applyPremiumFields])

  if (!tier || (itemType !== "product" && itemType !== "tool")) return null

  const plan = PLANS[tier]
  const name = pending?.name ?? listing?.name ?? `Your ${itemType}`
  const linkedWeek = parseWeekParam(searchParams.get(SUBMIT_LAUNCH_PARAMS.WEEK))
  const wanted = linkedWeek ?? pending?.wantedWeek ?? null
  const saved = listing ? getSavedWeek(listing) : (pending?.savedWeek ?? null)
  const payment = getPaymentWeek({
    wanted,
    listing: {
      status: listing?.status,
      launchYear: saved?.year,
      launchWeek: saved?.week,
    },
  })
  const launchWeek = isPlanActive ? saved : wanted

  const close = () => router.replace(ROUTES.SUBMIT)

  const retryPayment = () => {
    trackLaunchFunnel("launch_payment_retry", {
      itemType,
      tier,
      week: payment.week,
      place: LAUNCH_FUNNEL_PLACE.LAUNCH_RESULT,
    })
    if (pending && payment.week) {
      savePendingLaunch({ ...pending, wantedWeek: payment.week })
    }
    checkout.mutate(
      buildListingCheckout({ tier, itemType, itemId, wantedWeek: payment.week })
    )
  }

  const showBadge = () => {
    if (!pending) return
    onShowBadge(pending)
    close()
  }

  const getSuccessNote = () => {
    if (isApplyingFields) {
      return {
        isBusy: true,
        text: `Switching on ${plan.name} and saving your FAQs, screenshots and SEO fields. This can take a minute.`,
      }
    }
    if (hasFieldsError && pending) {
      return {
        text: "Your payment went through, but your FAQs, extra screenshots and SEO fields aren't saved yet. We kept a copy in this browser.",
        retry: { label: "Try again", run: () => applyPremiumFields(pending) },
      }
    }
    if (isPlanActive) return null
    return {
      isBusy: isFetching,
      text: `${plan.name} isn't active on your listing yet. It usually takes less than a minute.`,
      retry: { label: "Check again", run: () => void refreshListing() },
    }
  }
  const successNote = isSucceeded ? getSuccessNote() : null

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className={scheduleModalContainer}>
        <DialogHeader className="p-0 pr-8 text-left">
          <DialogTitle className="text-xl font-bold text-slate-900">
            {isSucceeded
              ? `${name} is launching with ${plan.name}`
              : `${name} is saved as a free launch`}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-slate-600">
            {isSucceeded
              ? `Payment confirmed.${launchWeek ? ` Launch week: ${formatWeekDates(launchWeek)}.` : ""} Your link is permanently Do-Follow, and your launch blog is written once the listing is approved.`
              : `The payment wasn't completed.${saved ? ` Launch week: ${formatWeekDates(saved)}.` : ""} You can still upgrade, or earn a Do-Follow link with our badge.`}
          </DialogDescription>
        </DialogHeader>

        {!isSucceeded && (
          <p className={launchChoiceNote}>
            {describePaymentWeek({
              ...payment,
              wanted,
              saved,
              planName: plan.name,
            })}
          </p>
        )}

        {successNote && (
          <div
            role="status"
            className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className={launchChoiceNote}>
              {successNote.isBusy && (
                <Spinner className="mr-2 inline size-3.5" />
              )}
              {successNote.text}
            </p>
            {successNote.retry && (
              <Button
                variant="outline"
                disabled={successNote.isBusy}
                onClick={successNote.retry.run}
              >
                {successNote.retry.label}
              </Button>
            )}
          </div>
        )}

        <DialogFooter className="mt-2 flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {isSucceeded ? (
            <>
              <Button
                size="lg"
                variant="outline"
                onClick={() => router.replace(ROUTES.DASHBOARD)}
              >
                Go to dashboard
              </Button>
              <Button size="lg" onClick={close}>
                Launch another
              </Button>
            </>
          ) : (
            <>
              {pending && (
                <Button size="lg" variant="outline" onClick={showBadge}>
                  Get the badge instead
                </Button>
              )}
              <Button
                size="lg"
                disabled={checkout.isPending}
                onClick={retryPayment}
              >
                {checkout.isPending && <Spinner className="size-3.5" />}
                Complete payment ({plan.price})
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
