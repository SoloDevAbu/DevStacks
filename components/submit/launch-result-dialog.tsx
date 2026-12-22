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
import { PLANS, TIER, isPaidTier } from "@/constants/plans"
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
import type { UserSubmissionDto } from "@/lib/api/ads"
import {
  getCheckoutReturnStatus,
  isPaymentUnconfirmed,
} from "@/utils/checkout-status"
import { readPendingLaunch } from "@/utils/submit/pending-launch"
import { buildListingCheckout } from "@/utils/submit/listing-checkout"
import {
  formatWeekDates,
  getPaymentWeek,
  getSavedWeek,
  type PaymentWeekReason,
} from "@/utils/launches/week-choice"
import { launchChoiceNote, scheduleModalContainer } from "@/utils/styles"

export type BadgeListing = Pick<
  UserSubmissionDto,
  "name" | "slug" | "type" | "websiteUrl"
>

interface LaunchResultDialogProps {
  onShowBadge: (listing: BadgeListing) => void
}

const describePaymentWeek = ({
  reason,
  week,
  wanted,
  saved,
  planName,
  isFree,
}: {
  reason: PaymentWeekReason
  week: SubmitWeek | null
  wanted: SubmitWeek | null
  saved: SubmitWeek | null
  planName: string
  isFree: boolean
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
    return isFree
      ? `${choice}The free launch is saved for ${formatWeekDates(saved)} instead, and paying moves it to ${dates}.`
      : `${choice}Your launch is booked for ${formatWeekDates(saved)}, and paying moves it to ${dates}.`
  }
  return `Paying switches it to ${planName} and you launch ${dates}.`
}

// Shown on /submit when an in-flow listing checkout returns or is abandoned. The listing already
// exists, usually as a Free launch; a successful payment upgrades it through the webhook.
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
  const isUnconfirmed = isPaymentUnconfirmed(searchParams)

  const [pending] = useState(() => readPendingLaunch(itemId))
  const checkout = useCheckout()
  const {
    mutate: applyPremiumFields,
    isPending: isApplyingFields,
    isError: hasFieldsError,
  } = useApplyPremiumFields()
  const hasApplied = useRef(false)

  const {
    data: listing,
    refetch: refreshListing,
    isFetching,
    isFetchedAfterMount,
  } = useLaunchedListing({
    itemId,
    awaitTier: hasPaid || isUnconfirmed ? tier : undefined,
  })
  const isPlanActive = tier !== undefined && hasReachedTier(listing, tier)
  const isSucceeded = hasPaid || isPlanActive
  // Until the listing has been read, an earlier payment may already have gone through.
  const isChecking = !isSucceeded && !isUnconfirmed && !isFetchedAfterMount

  useEffect(() => {
    if (!isSucceeded || !pending || hasApplied.current) return
    hasApplied.current = true
    applyPremiumFields(pending)
  }, [isSucceeded, pending, applyPremiumFields])

  if (!tier || (itemType !== "product" && itemType !== "tool")) return null

  const plan = PLANS[tier]
  const currentPlan = PLANS[listing?.tier ?? TIER.FREE]
  const isFree = currentPlan === PLANS[TIER.FREE]
  const name = listing?.name ?? `Your ${itemType}`
  const wanted = parseWeekParam(searchParams.get(SUBMIT_LAUNCH_PARAMS.WEEK))
  const saved = listing ? getSavedWeek(listing) : null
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
    checkout.mutate(
      buildListingCheckout({ tier, itemType, itemId, wantedWeek: payment.week })
    )
  }

  const showBadge = () => {
    if (!listing) return
    onShowBadge(listing)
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
  const waitingNote = {
    isBusy: isFetching,
    text: `${plan.name} switches on by itself once the payment is confirmed. If you didn't finish paying, you can upgrade from your dashboard.`,
    retry: { label: "Check again", run: () => void refreshListing() },
  }

  const getView = () => {
    if (isSucceeded) {
      return {
        title: `${name} is launching with ${plan.name}`,
        description: `Payment confirmed.${launchWeek ? ` Launch week: ${formatWeekDates(launchWeek)}.` : ""} Your link is permanently Do-Follow, and your launch blog is written once the listing is approved.`,
        note: getSuccessNote(),
      }
    }
    if (isUnconfirmed) {
      return {
        title: `Waiting for your payment for ${name}`,
        description:
          "Your payment isn't confirmed yet, which can take a few minutes with some payment methods. Your listing is saved, so please don't pay again.",
        note: waitingNote,
      }
    }
    if (isChecking) {
      return {
        title: "Checking your launch",
        description: "Reading your listing's current plan and week.",
        note: null,
      }
    }
    const savedWeek = saved ? ` Launch week: ${formatWeekDates(saved)}.` : ""
    return isFree
      ? {
          title: `${name} is saved as a free launch`,
          description: `The payment wasn't completed.${savedWeek} You can still upgrade, or earn a Do-Follow link with our badge.`,
          note: null,
        }
      : {
          title: `${name} is still on ${currentPlan.name}`,
          description: `The payment wasn't completed, so your plan hasn't changed.${savedWeek}`,
          note: null,
        }
  }
  const { title, description, note } = getView()
  const canPay = !isSucceeded && !isUnconfirmed

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className={scheduleModalContainer}>
        <DialogHeader className="p-0 pr-8 text-left">
          <DialogTitle className="text-xl font-bold text-slate-900">
            {title}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-slate-600">
            {description}
          </DialogDescription>
        </DialogHeader>

        {canPay && !isChecking && (
          <p className={launchChoiceNote}>
            {describePaymentWeek({
              ...payment,
              wanted,
              saved,
              planName: plan.name,
              isFree,
            })}
          </p>
        )}

        {note && (
          <div
            role="status"
            className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className={launchChoiceNote}>
              {note.isBusy && <Spinner className="mr-2 inline size-3.5" />}
              {note.text}
            </p>
            {note.retry && (
              <Button
                variant="outline"
                disabled={note.isBusy}
                onClick={note.retry.run}
              >
                {note.retry.label}
              </Button>
            )}
          </div>
        )}

        <DialogFooter className="mt-2 flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {!canPay ? (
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
              {listing && isFree && (
                <Button size="lg" variant="outline" onClick={showBadge}>
                  Get the badge instead
                </Button>
              )}
              <Button
                size="lg"
                disabled={checkout.isPending || isChecking}
                onClick={retryPayment}
              >
                {(checkout.isPending || isChecking) && (
                  <Spinner className="size-3.5" />
                )}
                Complete payment ({plan.price})
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
