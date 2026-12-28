"use client"

import type { ReactNode } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { LaunchWeekPicker } from "@/components/shared/launch-week-picker"
import { PLANS, TIER, isPaidTier, type Tier } from "@/constants/plans"
import { LAUNCH_FUNNEL_PLACE, type LaunchItemType } from "@/constants/launches"
import type { SubmitWeek } from "@/constants/routes"
import { RewardPriceNote } from "@/components/rewards/reward-price-note"
import { useRewardPrice } from "@/hooks/rewards/use-reward-price"
import { RefundNote } from "@/components/shared/refund-note"
import type { EarliestWeeks } from "@/utils/launches/free-limit"
import { isTierUpgrade } from "@/utils/launches/paid-week"
import { formatWeekDates } from "@/utils/launches/week-choice"
import { launchChoiceNote, scheduleModalContainer } from "@/utils/styles"
import { TierOptions } from "./tier-options"

export type LaunchChoice = "free" | "pay" | "credit"

const WEEK_FIELD_ID = "launch-week"

interface ScheduleLaunchDialogProps {
  isOpen: boolean
  onClose: () => void
  type: LaunchItemType
  name: string
  week: SubmitWeek | null
  isWeekFull: boolean
  // The full week that was cleared because the maker went back to Free.
  releasedWeek: SubmitWeek | null
  onSelectWeek: (week: SubmitWeek, isFreeFull: boolean) => void
  tier: Tier | null
  onSelectTier: (tier: Tier) => void
  creditTier?: Tier
  // Set when the credit is one launch from a pack.
  packUseLabel?: string
  packOffer?: ReactNode
  earliest: EarliestWeeks | null
  freeBlockNote: string | null
  isAwaitingCredit: boolean
  isCheckingCredit: boolean
  onCheckCredit: () => void
  // Set once waiting any longer is unlikely to help, and brings the pay button back.
  onStopAwaitingCredit?: () => void
  hasPremiumOnlyFields: boolean
  pendingChoice: LaunchChoice | null
  onLaunch: (choice: LaunchChoice) => void
}

export const ScheduleLaunchDialog = ({
  isOpen,
  onClose,
  type,
  name,
  week,
  isWeekFull,
  releasedWeek,
  onSelectWeek,
  tier,
  onSelectTier,
  creditTier,
  packUseLabel,
  packOffer,
  earliest,
  freeBlockNote,
  isAwaitingCredit,
  isCheckingCredit,
  onCheckCredit,
  onStopAwaitingCredit,
  hasPremiumOnlyFields,
  pendingChoice,
  onLaunch,
}: ScheduleLaunchDialogProps) => {
  const isBusy = pendingChoice !== null
  const rewardPrice = useRewardPrice(tier ?? TIER.PREMIUM)
  const isPaid = isPaidTier(tier)
  const primaryChoice: LaunchChoice = creditTier
    ? "credit"
    : isPaid
      ? "pay"
      : "free"
  const primaryLabel = {
    credit:
      packUseLabel ??
      `Launch with your ${PLANS[creditTier ?? TIER.PREMIUM].name} credit`,
    pay: `Pay ${rewardPrice.price} & launch`,
    free: tier ? "Launch for free" : "Choose a plan",
  }[primaryChoice]

  const canLaunch = (choice: LaunchChoice) =>
    !isBusy &&
    week !== null &&
    (choice !== "free" ||
      (tier !== null && !isWeekFull && freeBlockNote === null))

  const getWeekNote = (): string | null => {
    if (!week) {
      return releasedWeek
        ? `${formatWeekDates(releasedWeek)} has no free spots left. Pick a week with free spots to launch for free.`
        : "Pick a week to continue. Paid plans can launch in any week listed, full or not."
    }
    if (!isWeekFull || creditTier) return null
    const { name: planName, price } = PLANS[isPaid ? tier : TIER.PREMIUM]
    return `Free spots for ${formatWeekDates(week)} are full, so this week needs a paid plan: ${planName}, ${price} one-time.`
  }
  const weekNote = getWeekNote()

  const launchButton = (
    choice: LaunchChoice,
    label: string,
    variant: "default" | "outline"
  ) => (
    <Button
      type="button"
      size="lg"
      variant={variant}
      disabled={!canLaunch(choice)}
      onClick={() => onLaunch(choice)}
    >
      {pendingChoice === choice && <Spinner className="size-3.5" />}
      {label}
    </Button>
  )

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => !open && !isBusy && onClose()}
    >
      <DialogContent className={scheduleModalContainer}>
        <DialogHeader className="p-0 pr-8 text-left">
          <DialogTitle className="text-xl font-bold text-slate-900">
            Schedule {name || `your ${type}`}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-600">
            Pick your launch week and how you want to launch.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor={WEEK_FIELD_ID}
              className="text-xs font-semibold text-slate-700"
            >
              Launch week
            </Label>
            <LaunchWeekPicker
              id={WEEK_FIELD_ID}
              selected={week}
              onSelectWeek={onSelectWeek}
              itemType={type}
              place={LAUNCH_FUNNEL_PLACE.SUBMIT_DIALOG}
              tier={creditTier ?? tier ?? undefined}
              hasCredit={Boolean(creditTier)}
            />
            <p
              role="status"
              className={weekNote ? launchChoiceNote : "sr-only"}
            >
              {weekNote}
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-slate-700">
              Launch plan
            </span>
            <TierOptions
              value={tier}
              onChange={onSelectTier}
              creditTier={creditTier}
              earliest={earliest}
              isFreeBlocked={freeBlockNote !== null}
              variant="dialog"
              idPrefix="dialog"
            />
          </div>

          {freeBlockNote && !creditTier && (
            <p role="status" className={launchChoiceNote}>
              {freeBlockNote}
            </p>
          )}
          {freeBlockNote && !creditTier && !isAwaitingCredit && packOffer}

          {creditTier && tier && isTierUpgrade(creditTier, tier) && (
            <p role="status" className={launchChoiceNote}>
              Your credit launches this with {PLANS[creditTier].name}. You can
              upgrade to {PLANS[tier].name} from your dashboard after that.
            </p>
          )}

          {primaryChoice === "pay" && (
            <>
              <RewardPriceNote {...rewardPrice} />
              <RefundNote />
            </>
          )}

          {hasPremiumOnlyFields && (
            <p className={launchChoiceNote}>
              FAQs, extra screenshots and SEO fields are kept only with a paid
              plan. A free launch saves the rest of your listing.
            </p>
          )}

          {isAwaitingCredit && (
            <div
              role="status"
              className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <p className={launchChoiceNote}>
                We haven&apos;t received confirmation of your payment yet. Your
                draft is saved, so check again before you pay a second time.
              </p>
              {onStopAwaitingCredit && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={isBusy}
                  onClick={onStopAwaitingCredit}
                >
                  My payment didn&apos;t go through
                </Button>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="mt-2 flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {(isAwaitingCredit || primaryChoice !== "free") &&
            launchButton("free", "Launch for free", "outline")}
          {isAwaitingCredit ? (
            <Button
              type="button"
              size="lg"
              disabled={isBusy || isCheckingCredit}
              onClick={onCheckCredit}
            >
              {isCheckingCredit && <Spinner className="size-3.5" />}
              Check my payment
            </Button>
          ) : (
            launchButton(primaryChoice, primaryLabel, "default")
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
