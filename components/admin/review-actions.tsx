"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "@/components/ui/toast"
import { ReviewNotePoints } from "@/components/shared/review-note-points"
import {
  REJECTION_REASON_PRESETS,
  REVIEW_NOTE_MAX_LENGTH,
  REVIEW_NOTE_MAX_POINTS,
  REVIEW_NOTE_MIN_LENGTH,
  REVIEW_NOTE_POINT_MAX_LENGTH,
} from "@/constants/moderation"
import { toErrorMessage } from "@/utils/admin/format"
import { formatReviewPoints } from "@/utils/review-note"
import { mutedText } from "@/utils/styles"
import {
  rejectPointPresetRow,
  rejectPointRow,
  rejectPointSection,
  rejectPointSectionTitle,
} from "@/utils/admin/styles"

const isPreset = (point: string) => (REJECTION_REASON_PRESETS as readonly string[]).includes(point)

// Approve runs at once; reject collects reason points, which are emailed to the maker and shown
// on their dashboard.
export const ReviewActions = ({
  subject,
  onApprove,
  onReject,
  approveLabel = "Approve",
  showApprove = true,
  showReject = true,
}: {
  subject: string
  onApprove: () => Promise<unknown>
  onReject: (reviewNote: string) => Promise<unknown>
  approveLabel?: string
  showApprove?: boolean
  showReject?: boolean
}) => {
  const [open, setOpen] = useState(false)
  const [points, setPoints] = useState<string[]>([])
  const [draft, setDraft] = useState("")
  const [busy, setBusy] = useState(false)

  const note = formatReviewPoints(points)
  const customPoints = points.filter((point) => !isPreset(point))
  const atLimit = points.length >= REVIEW_NOTE_MAX_POINTS
  const trimmedDraft = draft.trim()
  const canAddDraft = trimmedDraft.length > 0 && !atLimit && !points.includes(trimmedDraft)
  const tooLong = note.length > REVIEW_NOTE_MAX_LENGTH
  const canReject = !busy && !tooLong && note.length >= REVIEW_NOTE_MIN_LENGTH

  const reset = () => {
    setPoints([])
    setDraft("")
  }

  const togglePreset = (preset: string, checked: boolean) =>
    setPoints((current) =>
      checked ? [...current, preset] : current.filter((point) => point !== preset)
    )

  const addDraft = () => {
    if (!canAddDraft) return
    setPoints((current) => [...current, trimmedDraft])
    setDraft("")
  }

  const removePoint = (target: string) =>
    setPoints((current) => current.filter((point) => point !== target))

  const run = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true)
    try {
      await action()
      toast.success(success)
      setOpen(false)
      reset()
    } catch (err) {
      toast.error(toErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {showApprove && (
        <Button disabled={busy} onClick={() => run(onApprove, `${subject} approved`)}>
          {approveLabel}
        </Button>
      )}
      {showReject && (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button variant="destructive" disabled={busy} />}>
            Reject
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Reject {subject.toLowerCase()}</DialogTitle>
              <DialogDescription>
                Pick or write the points the maker must fix. They get them by email and see them
                in their dashboard.
              </DialogDescription>
            </DialogHeader>

            <div className={rejectPointSection}>
              <p className={rejectPointSectionTitle}>Common reasons</p>
              {REJECTION_REASON_PRESETS.map((preset) => {
                const checked = points.includes(preset)
                const id = `reject-preset-${REJECTION_REASON_PRESETS.indexOf(preset)}`
                return (
                  <div key={preset} className={rejectPointPresetRow}>
                    <Checkbox
                      id={id}
                      checked={checked}
                      disabled={!checked && atLimit}
                      onCheckedChange={(value) => togglePreset(preset, value === true)}
                    />
                    <Label htmlFor={id} className="leading-snug font-normal">
                      {preset}
                    </Label>
                  </div>
                )
              })}
            </div>

            <div className={rejectPointSection}>
              <Label htmlFor="reject-custom-point" className={rejectPointSectionTitle}>
                Add your own point
              </Label>
              <div className="flex gap-2">
                <Input
                  id="reject-custom-point"
                  value={draft}
                  maxLength={REVIEW_NOTE_POINT_MAX_LENGTH}
                  placeholder="e.g. The pricing page returns a 404."
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault()
                      addDraft()
                    }
                  }}
                />
                <Button variant="outline" disabled={!canAddDraft} onClick={addDraft}>
                  Add
                </Button>
              </div>
              {customPoints.map((point) => (
                <div key={point} className={rejectPointRow}>
                  <span className="min-w-0 flex-1 break-words">{point}</span>
                  <Button variant="ghost" size="sm" onClick={() => removePoint(point)}>
                    Remove
                  </Button>
                </div>
              ))}
            </div>

            <div className={rejectPointSection}>
              <p className={rejectPointSectionTitle}>The maker will see</p>
              {points.length > 0 ? (
                <ReviewNotePoints note={note} className="text-sm text-slate-700" />
              ) : (
                <p className={mutedText}>Add at least one point.</p>
              )}
              <p className={mutedText}>
                {points.length}/{REVIEW_NOTE_MAX_POINTS} points · {note.length}/
                {REVIEW_NOTE_MAX_LENGTH} characters
              </p>
            </div>

            <DialogFooter>
              <Button
                variant="destructive"
                disabled={!canReject}
                onClick={() => run(() => onReject(note), `${subject} rejected`)}
              >
                Reject with {points.length === 1 ? "1 point" : `${points.length} points`}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
