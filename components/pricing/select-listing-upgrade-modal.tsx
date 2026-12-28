"use client"

import { useState } from "react"
import Link from "next/link"
import { Sparkles, Crown, CheckCircle2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { RewardPriceNote } from "@/components/rewards/reward-price-note"
import { UpgradeWeekField } from "@/components/shared/upgrade-week-field"
import { LAUNCH_FUNNEL_PLACE } from "@/constants/launches"
import { PAID_WEEK_CHOICE, PLANS, TIER, type PaidTier } from "@/constants/plans"
import { ROUTES } from "@/constants/routes"
import { useSession } from "@/lib/auth/client"
import { useUserSubmissions } from "@/hooks/ads/use-user-submissions"
import { useRewardPrice } from "@/hooks/rewards/use-reward-price"
import { useCheckout } from "@/hooks/payments/use-checkout"
import { useUpgradeWeek } from "@/hooks/launches/use-upgrade-week"
import { trackLaunchFunnel } from "@/lib/analytics/events"
import { isTierUpgrade } from "@/utils/launches/paid-week"
import { buildListingCheckout } from "@/utils/submit/listing-checkout"
import { readPendingLaunch } from "@/utils/submit/pending-launch"
import { upgradeModalContainer, upgradeListingCard } from "@/utils/styles"
import type { UserSubmissionDto } from "@/lib/api/ads"

interface SelectListingUpgradeModalProps {
  isOpen: boolean
  onClose: () => void
  targetTier: PaidTier
}

export const SelectListingUpgradeModal = ({
  isOpen,
  onClose,
  targetTier,
}: SelectListingUpgradeModalProps) => {
  const { data: session } = useSession()
  const user = session?.user
  const plan = PLANS[targetTier]

  const { data: submissions, isPending } = useUserSubmissions(
    true,
    isOpen && Boolean(user)
  )
  const checkoutMutation = useCheckout()
  const rewardPrice = useRewardPrice(targetTier)
  const [selectedItem, setSelectedItem] = useState<UserSubmissionDto | null>(
    null
  )

  const { week, setPickedWeek } = useUpgradeWeek(selectedItem ?? {})

  const isEligible = (item: UserSubmissionDto): boolean =>
    item.status !== "rejected" && isTierUpgrade(item.tier, targetTier)

  const selectItem = (item: UserSubmissionDto) => {
    setSelectedItem(item)
    setPickedWeek(null)
  }

  const handleProceed = () => {
    if (!selectedItem) return
    trackLaunchFunnel("launch_paid_click", {
      itemType: selectedItem.type,
      tier: targetTier,
      week,
      place: LAUNCH_FUNNEL_PLACE.PRICING,
    })
    checkoutMutation.mutate(
      buildListingCheckout({
        tier: targetTier,
        itemType: selectedItem.type,
        itemId: selectedItem.id,
        wantedWeek: week,
        returnToSubmit: readPendingLaunch(selectedItem.id) !== null,
        rewardId: rewardPrice.rewardId,
      }),
      { onError: rewardPrice.handleCheckoutError }
    )
  }

  const handlePrePurchaseCredit = () => {
    trackLaunchFunnel("launch_paid_click", {
      tier: targetTier,
      place: LAUNCH_FUNNEL_PLACE.PRICING,
    })
    checkoutMutation.mutate({
      paymentType: "listing",
      tier: targetTier,
      returnToSubmit: true,
    })
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => !open && !checkoutMutation.isPending && onClose()}
    >
      <DialogContent className={upgradeModalContainer}>
        <DialogHeader className="border-b border-slate-100 p-6 text-left">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              {targetTier === TIER.PREMIUM_PLUS ? (
                <Crown className="size-5" />
              ) : (
                <Sparkles className="size-5" />
              )}
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-slate-900">
                {user ? `Upgrade to ${plan.name}` : `Launch with ${plan.name}`}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500">
                {user
                  ? `Select one of your submitted listings to upgrade for ${plan.price} (${plan.period}).`
                  : `${plan.price} ${plan.period}. Your plan stays selected while you sign in.`}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex flex-1 flex-col overflow-y-auto p-6">
          {!user ? (
            <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
              <div className="flex flex-col gap-1">
                <span className="text-sm font-semibold text-slate-900">
                  Launching something new?
                </span>
                <p className="text-xs text-slate-600">
                  Fill in your launch with {plan.name} selected. You sign in and
                  pick {PAID_WEEK_CHOICE} before you pay. To upgrade a listing
                  you already have, sign in and open your dashboard.
                </p>
              </div>
              <Button
                size="lg"
                className="mt-2"
                nativeButton={false}
                render={
                  <Link href={ROUTES.SUBMIT_ENTRY({ tier: targetTier })} />
                }
              >
                Continue with {plan.name} →
              </Button>
            </div>
          ) : isPending ? (
            <div className="flex items-center justify-center py-12">
              <Spinner className="size-6 text-blue-600" />
            </div>
          ) : !submissions || submissions.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
              <div className="flex size-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <Sparkles className="size-5" />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-sm font-semibold text-slate-900">
                  No listings found
                </span>
                <p className="text-xs text-slate-500">
                  You haven&apos;t submitted any developer tools or products
                  yet.
                </p>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                <Button
                  size="sm"
                  className="bg-blue-600 text-xs font-semibold text-white hover:bg-blue-700"
                  onClick={handlePrePurchaseCredit}
                  disabled={checkoutMutation.isPending}
                >
                  <Sparkles className="mr-1.5 size-3.5" />
                  Pre-purchase {plan.name} Credit ({plan.price})
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs font-semibold"
                  nativeButton={false}
                  render={
                    <Link href={ROUTES.SUBMIT_ENTRY({ tier: TIER.FREE })} />
                  }
                >
                  Submit Free First
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              <span className="text-xs font-semibold text-slate-700">
                Choose a listing to upgrade:
              </span>
              <div className="flex flex-col gap-2">
                {submissions.map((item) => {
                  const eligible = isEligible(item)
                  const isSelected = selectedItem?.id === item.id

                  return (
                    <Button
                      key={item.id}
                      type="button"
                      variant="ghost"
                      aria-pressed={isSelected}
                      disabled={!eligible}
                      onClick={() => selectItem(item)}
                      className={upgradeListingCard(isSelected, !eligible)}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar className="size-9 rounded-lg border border-slate-200">
                          {item.logoUrl ? (
                            <AvatarImage src={item.logoUrl} alt={item.name} />
                          ) : null}
                          <AvatarFallback className="rounded-lg text-xs font-bold uppercase">
                            {item.name.slice(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex min-w-0 flex-col">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-xs font-bold text-slate-900">
                              {item.name}
                            </span>
                            <Badge
                              variant="outline"
                              className="text-[10px] uppercase"
                            >
                              {item.type}
                            </Badge>
                            {item.status === "pending" && (
                              <Badge
                                variant="outline"
                                className="border-amber-300 bg-amber-50 text-[10px] text-amber-700"
                              >
                                Scheduled / Pending
                              </Badge>
                            )}
                          </div>
                          <span className="truncate text-[11px] text-slate-500">
                            {item.tagline || item.websiteUrl}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {!eligible ? (
                          <Badge variant="secondary" className="text-[10px]">
                            {item.tier === targetTier
                              ? "Current Plan"
                              : "Already Upgraded"}
                          </Badge>
                        ) : isSelected ? (
                          <CheckCircle2 className="size-5 text-blue-600" />
                        ) : (
                          <div className="size-4 rounded-full border border-slate-300" />
                        )}
                      </div>
                    </Button>
                  )
                })}
              </div>

              {selectedItem && (
                <UpgradeWeekField
                  id="pricing-upgrade-week"
                  listing={selectedItem}
                  week={week}
                  onSelectWeek={setPickedWeek}
                  tier={targetTier}
                  itemType={selectedItem.type}
                  place={LAUNCH_FUNNEL_PLACE.PRICING}
                />
              )}

              {selectedItem && <RewardPriceNote {...rewardPrice} />}

              <div className="mt-4 flex flex-col gap-2 rounded-lg border border-dashed border-blue-200 bg-blue-50/50 p-3 text-[11px] text-slate-600 sm:flex-row sm:items-center sm:justify-between">
                <span>
                  Want to submit a new product directly with {plan.name}?
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handlePrePurchaseCredit}
                  disabled={checkoutMutation.isPending}
                  className="h-7 border-blue-300 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                >
                  <Sparkles className="mr-1.5 size-3" />
                  Pre-pay & Unlock Studio ({plan.price})
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/50 p-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={checkoutMutation.isPending}
            className="text-xs"
          >
            Cancel
          </Button>
          {user && (
            <Button
              type="button"
              size="sm"
              onClick={handleProceed}
              disabled={!selectedItem || checkoutMutation.isPending}
              className="gap-1.5 bg-blue-600 text-xs font-semibold text-white hover:bg-blue-700"
            >
              {checkoutMutation.isPending ? (
                <>
                  <Spinner className="size-3.5" />
                  <span>Redirecting...</span>
                </>
              ) : (
                <span>Proceed to Checkout ({rewardPrice.price})</span>
              )}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
