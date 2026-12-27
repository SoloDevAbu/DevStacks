"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { DialogFooter } from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import {
  FREE_REASONS,
  FREE_REASON_DETAILS_MAX,
  FREE_REASON_LABEL,
  type FreeReason,
} from "@/constants/free-reason"
import { useSaveFreeReason } from "@/hooks/launches/use-free-reason"
import { trackLaunchFunnel } from "@/lib/analytics/events"
import { freeReasonOption } from "@/utils/styles"

const DETAILS_ID = "free-reason-details"

export const FreeReasonForm = ({ onDone }: { onDone: () => void }) => {
  const [reasons, setReasons] = useState<FreeReason[]>([])
  const [details, setDetails] = useState("")
  const { mutate, isPending, isError } = useSaveFreeReason()
  const hasAnswer = reasons.length > 0 || details.trim().length > 0

  const toggle = (reason: FreeReason, isChecked: boolean) =>
    setReasons((current) =>
      isChecked
        ? [...current, reason]
        : current.filter((value) => value !== reason)
    )

  const send = () =>
    mutate(
      { reasons, details },
      {
        onSuccess: () => {
          trackLaunchFunnel("free_reason_sent", {})
          onDone()
        },
      }
    )

  return (
    <>
      <FieldGroup className="gap-4 border-t border-dashed border-border pt-4">
        <FieldSet className="gap-3">
          <FieldLegend variant="label">
            Why did you choose free? (optional)
          </FieldLegend>
          {FREE_REASONS.map((reason) => (
            <Field key={reason} orientation="horizontal">
              <Checkbox
                id={`free-reason-${reason}`}
                checked={reasons.includes(reason)}
                onCheckedChange={(isChecked) => toggle(reason, isChecked)}
              />
              <FieldLabel
                htmlFor={`free-reason-${reason}`}
                className={freeReasonOption}
              >
                {FREE_REASON_LABEL[reason]}
              </FieldLabel>
            </Field>
          ))}
        </FieldSet>
        <Field>
          <FieldLabel htmlFor={DETAILS_ID}>Anything to add?</FieldLabel>
          <Textarea
            id={DETAILS_ID}
            value={details}
            maxLength={FREE_REASON_DETAILS_MAX}
            onChange={(event) => setDetails(event.target.value)}
          />
        </Field>
        {isError && (
          <FieldError>
            Your answer didn&apos;t send. Please try again.
          </FieldError>
        )}
      </FieldGroup>

      <DialogFooter className="mt-2 flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          size="lg"
          variant="outline"
          disabled={isPending}
          onClick={onDone}
        >
          Skip
        </Button>
        <Button
          type="button"
          size="lg"
          disabled={!hasAnswer || isPending}
          onClick={send}
        >
          {isPending && <Spinner className="size-3.5" />}
          Send answer
        </Button>
      </DialogFooter>
    </>
  )
}
