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
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { toast } from "@/components/ui/toast"
import { LaunchWeekPicker } from "@/components/shared/launch-week-picker"
import type { LaunchFunnelPlace, LaunchItemType } from "@/constants/launches"
import { SUBMISSION_STATUS } from "@/constants/moderation"
import { PLANS, TIER, isPaidTier, type Tier } from "@/constants/plans"
import type { SubmitWeek } from "@/constants/routes"
import { useChangeLaunchWeek } from "@/hooks/launches/use-change-launch-week"
import { useFreeLaunchOptions } from "@/hooks/launches/use-free-launch-options"
import { useSession } from "@/lib/auth/client"
import { trackLaunchFunnel } from "@/lib/analytics/events"
import {
  formatWeekDates,
  getSavedWeek,
  isFreeWeekFull,
  isSameWeek,
  type ListingSchedule,
} from "@/utils/launches/week-choice"
import { launchChoiceNote, scheduleModalContainer } from "@/utils/styles"

interface LaunchWeekDialogProps {
  item: ListingSchedule & {
    id: string
    name: string
    tier?: Tier | null
    itemType: LaunchItemType
    awaitingPayment?: boolean
  }
  place: LaunchFunnelPlace
  onClose: () => void
  onBooked: () => void
  // Opens the paid plans for a week without free spots. Leave out where paying is offered already.
  onUpgrade?: (week: SubmitWeek) => void
}

const offerPlan = PLANS[TIER.PREMIUM]

// Moves a launch that isn't live, and books a free week for a listing whose maker chose a paid plan
// but didn't pay.
export const LaunchWeekDialog = ({
  item,
  place,
  onClose,
  onBooked,
  onUpgrade,
}: LaunchWeekDialogProps) => {
  const isUnpaid = Boolean(item.awaitingPayment)
  const saved = isUnpaid ? null : getSavedWeek(item)
  const [week, setWeek] = useState<SubmitWeek | null>(saved)
  const { data: session } = useSession()
  const { weeks, freeBlockNote: blockNote } = useFreeLaunchOptions(
    session?.user.id
  )
  // The limit and full weeks close new free launches, not one that is already booked.
  const freeBlockNote = isUnpaid ? blockNote : null
  const change = useChangeLaunchWeek()
  const isPaid = isPaidTier(item.tier)
  const isUnchanged = isSameWeek(week, saved)
  const isFull = !isPaid && !isUnchanged && isFreeWeekFull(weeks, week)
  const fieldId = `launch-week-${item.id}`

  const getDescription = () => {
    if (!saved) return "You won't be charged. You can still upgrade later."
    const reach = isPaid
      ? `${PLANS[item.tier ?? TIER.PREMIUM].name} can launch in any week listed.`
      : "Free launches can move to any week with free spots left."
    return `Booked for ${formatWeekDates(saved)}. You can change it until it goes live. ${reach}`
  }

  const getFullNote = () => {
    if (!isFull || !week) return null
    return onUpgrade
      ? `Free spots for ${formatWeekDates(week)} are full. ${offerPlan.name} (${offerPlan.price} ${offerPlan.period}) can still launch that week.`
      : "That week has no free spots left. Pick another one."
  }
  const fullNote = getFullNote()

  const book = async () => {
    if (!week) return
    try {
      await change.mutateAsync({
        itemType: item.itemType,
        itemId: item.id,
        launchYear: week.year,
        launchWeek: week.week,
      })
    } catch (error) {
      toast.error(
        "Couldn't book this week",
        error instanceof Error ? error.message : "Please try again."
      )
      return
    }
    trackLaunchFunnel(isUnpaid ? "launch_free" : "launch_week_changed", {
      itemType: item.itemType,
      week,
      place,
    })
    toast.success(
      isUnpaid ? "Launch scheduled" : "Launch week changed",
      `${item.name} is booked for ${formatWeekDates(week)}.`
    )
    onBooked()
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && !change.isPending && onClose()}
    >
      <DialogContent className={scheduleModalContainer}>
        <DialogHeader className="p-0 pr-8 text-left">
          <DialogTitle className="text-xl font-bold text-slate-900">
            {isUnpaid
              ? `Pick a free week for ${item.name}`
              : `Change launch week for ${item.name}`}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-600">
            {getDescription()}
          </DialogDescription>
        </DialogHeader>

        {freeBlockNote ? (
          <p role="status" className={launchChoiceNote}>
            {freeBlockNote}
          </p>
        ) : (
          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor={fieldId}
              className="text-xs font-semibold text-slate-700"
            >
              Launch week
            </Label>
            <LaunchWeekPicker
              id={fieldId}
              selected={week}
              onSelectWeek={setWeek}
              itemType={item.itemType}
              place={place}
              tier={item.tier ?? undefined}
              isReviewed={item.status === SUBMISSION_STATUS.APPROVED}
            />
            <p
              role="status"
              className={fullNote ? launchChoiceNote : "sr-only"}
            >
              {fullNote}
            </p>
          </div>
        )}

        <DialogFooter className="mt-2 flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            size="lg"
            variant="outline"
            disabled={change.isPending}
            onClick={onClose}
          >
            Back
          </Button>
          {isFull && week && onUpgrade ? (
            <Button size="lg" onClick={() => onUpgrade(week)}>
              See paid plans
            </Button>
          ) : (
            !freeBlockNote && (
              <Button
                size="lg"
                disabled={!week || isUnchanged || isFull || change.isPending}
                onClick={book}
              >
                {change.isPending && <Spinner className="size-3.5" />}
                {isUnpaid ? "Launch for free" : "Change week"}
              </Button>
            )
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
