"use client"

import { useState } from "react"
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
import { FreeReasonForm } from "@/components/submit/free-reason-form"
import { RefundNote } from "@/components/shared/refund-note"
import { PLANS, TIER } from "@/constants/plans"
import type { SubmitWeek } from "@/constants/routes"
import { useRewardPrice } from "@/hooks/rewards/use-reward-price"
import { useFreeReasonPrompt } from "@/hooks/launches/use-free-reason"
import { describeGoLive, formatWeekDates } from "@/utils/launches/week-choice"
import {
  launchChoiceNote,
  launchOfferText,
  launchOfferTitle,
  scheduleModalContainer,
} from "@/utils/styles"

const offerPlan = PLANS[TIER.PREMIUM]

interface SoonerOfferDialogProps {
  name: string
  status?: string | null
  booked: SubmitWeek
  offered: SubmitWeek
  isOpeningCheckout: boolean
  onAccept: () => void
  onDecline: () => void
  onClose: () => void
}

// Shown once a free launch is saved, so declining or closing it never costs the maker anything.
export const SoonerOfferDialog = ({
  name,
  status,
  booked,
  offered,
  isOpeningCheckout,
  onAccept,
  onDecline,
  onClose,
}: SoonerOfferDialogProps) => {
  const { price } = useRewardPrice(offerPlan.id)
  const bookedDates = formatWeekDates(booked)
  const offeredDates = formatWeekDates(offered)
  const { canAsk, markAsked } = useFreeReasonPrompt()
  const [isAskingWhy, setIsAskingWhy] = useState(false)

  const decline = () => {
    onDecline()
    if (!canAsk) return onClose()
    markAsked()
    setIsAskingWhy(true)
  }

  const handleOpenChange = (open: boolean) => {
    if (open || isOpeningCheckout) return
    if (isAskingWhy) return onClose()
    decline()
  }

  return (
    <Dialog open onOpenChange={handleOpenChange}>
      <DialogContent className={scheduleModalContainer}>
        <DialogHeader className="p-0 pr-8 text-left">
          <DialogTitle className="text-xl font-bold break-words text-slate-900">
            {name} is booked for{" "}
            <span className="whitespace-nowrap">{bookedDates}</span>
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-slate-600">
            {describeGoLive(booked, status)}
          </DialogDescription>
        </DialogHeader>

        {isAskingWhy ? (
          <FreeReasonForm onDone={onClose} />
        ) : (
          <>
            <div className="flex flex-col gap-2 border-t border-dashed border-border pt-4">
              <h3 className={launchOfferTitle}>
                You can launch sooner, {offeredDates}
              </h3>
              <p className={launchOfferText}>
                The free spots for that week are full, but {offerPlan.name} can
                still book it for {price}, paid once. You also get a
                verified badge and a permanent Do-Follow link.
              </p>
              <p className={launchOfferText}>
                {describeGoLive(offered, status)}
              </p>
              <p className={launchChoiceNote}>
                If you don&apos;t finish paying, you keep {bookedDates} for
                free.
              </p>
              <RefundNote />
            </div>

            <DialogFooter className="mt-2 flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                size="lg"
                variant="outline"
                disabled={isOpeningCheckout}
                onClick={decline}
              >
                Keep my free date
              </Button>
              <Button
                type="button"
                size="lg"
                disabled={isOpeningCheckout}
                onClick={onAccept}
              >
                {isOpeningCheckout && <Spinner className="size-3.5" />}
                Launch {offeredDates} for {price}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
