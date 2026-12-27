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
import type { SubmitWeek } from "@/constants/routes"
import { useBookFreeWeek } from "@/hooks/launches/use-book-free-week"
import { useFreeLaunchOptions } from "@/hooks/launches/use-free-launch-options"
import { useSession } from "@/lib/auth/client"
import { trackLaunchFunnel } from "@/lib/analytics/events"
import { formatWeekDates, isFreeWeekFull } from "@/utils/launches/week-choice"
import { launchChoiceNote, scheduleModalContainer } from "@/utils/styles"

interface FreeWeekDialogProps {
  item: { id: string; name: string; itemType: LaunchItemType }
  place: LaunchFunnelPlace
  onClose: () => void
  onBooked: () => void
}

// Books a free week for a listing whose maker chose a paid plan but didn't pay.
export const FreeWeekDialog = ({
  item,
  place,
  onClose,
  onBooked,
}: FreeWeekDialogProps) => {
  const [week, setWeek] = useState<SubmitWeek | null>(null)
  const { data: session } = useSession()
  const { weeks, freeBlockNote } = useFreeLaunchOptions(session?.user.id)
  const booking = useBookFreeWeek()
  const isFull = isFreeWeekFull(weeks, week)
  const fieldId = `free-week-${item.id}`

  const book = async () => {
    if (!week) return
    try {
      await booking.mutateAsync({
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
    trackLaunchFunnel("launch_free", { itemType: item.itemType, week, place })
    toast.success(
      "Launch scheduled",
      `${item.name} is booked for ${formatWeekDates(week)}.`
    )
    onBooked()
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && !booking.isPending && onClose()}
    >
      <DialogContent className={scheduleModalContainer}>
        <DialogHeader className="p-0 pr-8 text-left">
          <DialogTitle className="text-xl font-bold text-slate-900">
            Pick a free week for {item.name}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-600">
            You won&apos;t be charged. You can still upgrade later.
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
            />
            <p role="status" className={isFull ? launchChoiceNote : "sr-only"}>
              {isFull && "That week has no free spots left. Pick another one."}
            </p>
          </div>
        )}

        <DialogFooter className="mt-2 flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            size="lg"
            variant="outline"
            disabled={booking.isPending}
            onClick={onClose}
          >
            Back
          </Button>
          {!freeBlockNote && (
            <Button
              size="lg"
              disabled={!week || isFull || booking.isPending}
              onClick={book}
            >
              {booking.isPending && <Spinner className="size-3.5" />}
              Launch for free
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
