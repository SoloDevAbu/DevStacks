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
import { LaunchWeekDialog } from "@/components/shared/launch-week-dialog"
import { RewardPriceNote } from "@/components/rewards/reward-price-note"
import { RefundNote } from "@/components/shared/refund-note"
import { PLANS, TIER, isPaidTier } from "@/constants/plans"
import { LAUNCH_FUNNEL_PLACE } from "@/constants/launches"
import {
  ROUTES,
  SUBMIT_LAUNCH_PARAMS,
  parseWeekParam,
  type SubmitWeek,
} from "@/constants/routes"
import { useCheckout } from "@/hooks/payments/use-checkout"
import { useRewardPrice } from "@/hooks/rewards/use-reward-price"
import { usePageRestored } from "@/hooks/shared/use-page-restored"
import { useWaitPeriod } from "@/hooks/shared/use-wait-period"
import { useApplyPremiumFields } from "@/hooks/submit/use-apply-premium-fields"
import {
  hasReachedTier,
  useLaunchedListing,
} from "@/hooks/submit/use-launched-listing"
import { trackLaunchFunnel } from "@/lib/analytics/events"
import type { UserSubmissionDto } from "@/lib/api/ads"
import {
  CHECKOUT_RETURN_PARAMS,
  getCheckoutReturnStatus,
  isPaymentUnconfirmed,
} from "@/utils/checkout-status"
import { dropUrlParams } from "@/utils/submit/entry"
import { readPendingLaunch } from "@/utils/submit/pending-launch"
import { buildListingCheckout } from "@/utils/submit/listing-checkout"
import {
  describeGoLive,
  formatWeekDates,
  getPaymentWeek,
  getSavedWeek,
  hasWeekStarted,
  isSameWeek,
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
  isAwaitingPayment,
}: {
  reason: PaymentWeekReason
  week: SubmitWeek | null
  wanted: SubmitWeek | null
  saved: SubmitWeek | null
  planName: string
  isAwaitingPayment: boolean
}): string => {
  if (!week || reason === "live") {
    return `Your listing is already live. Paying switches it to ${planName}, and its launch week stays the same.`
  }
  const dates = formatWeekDates(week)
  const startedWeek = wanted ?? saved
  if (isAwaitingPayment && reason !== "started") {
    return `Paying books ${dates} with ${planName}.`
  }
  if (reason === "started" && startedWeek) {
    return `${formatWeekDates(startedWeek)} has already started. If you pay now, you launch ${dates} instead.`
  }
  if (reason === "moves" && saved) {
    const choice = isSameWeek(wanted, week) ? ", the week you picked" : ""
    return `Your launch is booked for ${formatWeekDates(saved)}. Paying moves it to ${dates}${choice}.`
  }
  return `Paying switches it to ${planName} and you launch ${dates}.`
}

const UNKNOWN_RETURN_WAIT_MS = 10_000

// Shown on /submit when an in-flow listing checkout returns or is abandoned. The listing already
// exists, either awaiting payment without a date or as a free launch whose maker accepted an earlier
// week; a successful payment upgrades it through the webhook.
export const LaunchResultDialog = ({
  onShowBadge,
}: LaunchResultDialogProps) => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const itemId = searchParams.get(SUBMIT_LAUNCH_PARAMS.ID) ?? ""
  const itemType = searchParams.get(SUBMIT_LAUNCH_PARAMS.TYPE)
  const tierParam = searchParams.get(SUBMIT_LAUNCH_PARAMS.TIER)
  const tier = isPaidTier(tierParam) ? tierParam : undefined
  const returnStatus = getCheckoutReturnStatus(searchParams)
  const hasPaid = returnStatus === "succeeded"
  const isUnconfirmed = isPaymentUnconfirmed(searchParams)
  // Browser Back from the payment page brings no status at all, even after paying.
  const isStatusUnknown = returnStatus === null && !isUnconfirmed
  const { isWaiting, restart: restartWait } = useWaitPeriod(
    UNKNOWN_RETURN_WAIT_MS
  )
  const isSettling = isStatusUnknown && isWaiting

  const [pending] = useState(() => readPendingLaunch(itemId))
  const checkout = useCheckout()
  const rewardPrice = useRewardPrice(tier ?? TIER.PREMIUM)
  const {
    mutate: applyPremiumFields,
    isPending: isApplyingFields,
    isError: hasFieldsError,
  } = useApplyPremiumFields()
  const hasApplied = useRef(false)
  const [isPickingFreeWeek, setIsPickingFreeWeek] = useState(false)

  const {
    data: listing,
    refetch: refreshListing,
    isFetching,
    isFetchedAfterMount,
    isError: hasReadError,
  } = useLaunchedListing({
    itemId,
    awaitTier: hasPaid || isUnconfirmed || isSettling ? tier : undefined,
  })
  const isPlanActive = tier !== undefined && hasReachedTier(listing, tier)
  const isSucceeded = hasPaid || isPlanActive
  const isUnreadable = isFetchedAfterMount && (hasReadError || !listing)
  // Until the listing has been read, an earlier payment may already have gone through.
  const isChecking = !isFetchedAfterMount || isSettling
  const canPay = !isSucceeded && !isUnconfirmed
  const isReadyToPay = canPay && !isChecking && !isUnreadable

  usePageRestored(() => {
    checkout.reset()
    restartWait()
    void refreshListing()
  })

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
      awaitingPayment: listing?.awaitingPayment,
    },
  })

  const close = () => router.replace(ROUTES.SUBMIT)

  const retryPayment = () => {
    trackLaunchFunnel("launch_payment_retry", {
      itemType,
      tier,
      week: payment.week,
      place: LAUNCH_FUNNEL_PLACE.LAUNCH_RESULT,
    })
    // This return is over: coming back from the new checkout must not repeat its status.
    dropUrlParams(CHECKOUT_RETURN_PARAMS)
    checkout.mutate(
      buildListingCheckout({
        tier,
        itemType,
        itemId,
        wantedWeek: payment.week,
        rewardId: rewardPrice.rewardId,
      }),
      { onError: rewardPrice.handleCheckoutError }
    )
  }

  const showBadge = () => {
    if (!listing) return
    onShowBadge(listing)
    close()
  }

  const checkAgain = {
    label: "Check again",
    run: () => void refreshListing(),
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
        text: "Your FAQs, extra screenshots and SEO fields aren't saved yet. We kept a copy in this browser.",
        retry: { label: "Try again", run: () => applyPremiumFields(pending) },
      }
    }
    if (isPlanActive) return null
    return {
      isBusy: isFetching,
      text: "This usually takes less than a minute.",
      retry: checkAgain,
    }
  }

  const waitingNote = {
    isBusy: isFetching,
    text: `${plan.name} switches on by itself once the payment is confirmed. If you didn't finish paying, you can upgrade from your dashboard.`,
    retry: checkAgain,
  }

  const savedWeek = saved ? ` Launch week: ${formatWeekDates(saved)}.` : ""
  const goLive =
    saved && !hasWeekStarted(saved)
      ? ` ${describeGoLive(saved, listing?.status)}`
      : ""

  const getView = () => {
    if (isPlanActive) {
      return {
        title: `${name} is launching with ${plan.name}`,
        description: `Payment confirmed.${savedWeek}${goLive} Your link is permanently Do-Follow, and your launch blog is written once the listing is approved.`,
        note: getSuccessNote(),
      }
    }
    if (hasPaid) {
      const move =
        listing && payment.week && !isSameWeek(saved, payment.week)
          ? ` and your launch moves to ${formatWeekDates(payment.week)}`
          : ""
      return {
        title: `Finishing your ${plan.name} launch`,
        description: `Your payment was sent. Once we confirm it, ${plan.name} switches on${move}.`,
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
    if (isUnreadable) {
      return {
        title: "We couldn't read your listing",
        description:
          "So we can't tell whether a payment went through. If you're signed out, sign in first.",
        note: {
          isBusy: isFetching,
          text: "Check again before you pay.",
          retry: checkAgain,
        },
      }
    }
    if (isChecking) {
      return {
        title: "Checking your launch",
        description: isSettling
          ? "If you already paid, please wait. We're checking whether your payment has arrived."
          : "Reading your listing's current plan and week.",
        note: null,
      }
    }
    const outcome = isStatusUnknown
      ? "We haven't received a payment"
      : "The payment wasn't completed"
    const note = isStatusUnknown
      ? {
          isBusy: isFetching,
          text: "If you already paid, wait and check again.",
          retry: checkAgain,
        }
      : null
    if (listing?.awaitingPayment) {
      return {
        title: `${name} is waiting for payment`,
        description: `${outcome}, so it isn't scheduled yet. Complete the payment, or pick a week with free spots. Your listing is saved in your dashboard.`,
        note,
      }
    }
    return isFree
      ? {
          title: `${name} is saved as a free launch`,
          description: `${outcome}.${savedWeek} You can still upgrade, or earn a Do-Follow link with our badge.`,
          note,
        }
      : {
          title: `${name} is still on ${currentPlan.name}`,
          description: `${outcome}, so your plan hasn't changed.${savedWeek}`,
          note,
        }
  }
  const { title, description, note } = getView()

  if (isPickingFreeWeek && listing) {
    return (
      <LaunchWeekDialog
        item={{ id: itemId, name, itemType, awaitingPayment: true }}
        place={LAUNCH_FUNNEL_PLACE.LAUNCH_RESULT}
        onClose={() => setIsPickingFreeWeek(false)}
        onBooked={showBadge}
      />
    )
  }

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

        {isReadyToPay && (
          <>
            <p className={launchChoiceNote}>
              {describePaymentWeek({
                ...payment,
                wanted,
                saved,
                planName: plan.name,
                isAwaitingPayment: Boolean(listing?.awaitingPayment),
              })}
            </p>
            <RewardPriceNote {...rewardPrice} />
            <RefundNote isLive={!payment.week} />
          </>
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
              {isReadyToPay && isFree && (
                <Button
                  size="lg"
                  variant="outline"
                  onClick={
                    listing?.awaitingPayment
                      ? () => setIsPickingFreeWeek(true)
                      : showBadge
                  }
                >
                  {listing?.awaitingPayment
                    ? "Pick a free week"
                    : "Get the badge instead"}
                </Button>
              )}
              <Button
                size="lg"
                disabled={checkout.isPending || !isReadyToPay}
                onClick={retryPayment}
              >
                {(checkout.isPending || isChecking) && (
                  <Spinner className="size-3.5" />
                )}
                Complete payment ({rewardPrice.price})
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
