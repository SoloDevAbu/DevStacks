"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { useResolveClaim } from "@/hooks/admin/use-admin"
import {
  CLAIM_RESOLUTION_ACTION,
  CLAIM_TRANSFER_TARGET,
  type ClaimResolutionAction,
  type ClaimTransferTarget,
} from "@/constants/claims"
import { toErrorMessage } from "@/utils/admin/format"

const ACTION_CONFIG: Record<
  ClaimResolutionAction,
  { label: string; title: string; description: string; success: string }
> = {
  [CLAIM_RESOLUTION_ACTION.TRANSFER_OWNERSHIP]: {
    label: "Transfer ownership",
    title: "Transfer listing ownership",
    description:
      "Reassigns this listing and its launch entry to the claimant's account (matched by user ID or email).",
    success: "Ownership transferred and claim resolved.",
  },
  [CLAIM_RESOLUTION_ACTION.REMOVE_LISTING]: {
    label: "Remove listing",
    title: "Remove unauthorized listing",
    description:
      "Soft-deletes and rejects this listing so the rightful owner can submit fresh.",
    success: "Listing removed and claim resolved.",
  },
  [CLAIM_RESOLUTION_ACTION.DISMISS]: {
    label: "Dismiss",
    title: "Dismiss claim",
    description:
      "Marks this claim as dismissed without changing the existing listing.",
    success: "Claim dismissed.",
  },
}

export const ClaimReviewActions = ({
  id,
  reporterEmail,
  reporterAccountEmail,
}: {
  id: string
  reporterEmail: string
  reporterAccountEmail: string | null
}) => {
  const resolveClaim = useResolveClaim()
  const [selectedAction, setSelectedAction] =
    useState<ClaimResolutionAction | null>(null)
  const [adminNote, setAdminNote] = useState("")
  const [transferTarget, setTransferTarget] = useState<ClaimTransferTarget>(
    reporterAccountEmail
      ? CLAIM_TRANSFER_TARGET.ACCOUNT
      : CLAIM_TRANSFER_TARGET.CONTACT_EMAIL
  )

  const hasAccountMismatch =
    Boolean(reporterAccountEmail) &&
    reporterAccountEmail!.toLowerCase() !== reporterEmail.toLowerCase()

  const activeConfig = selectedAction ? ACTION_CONFIG[selectedAction] : null

  const handleConfirm = async () => {
    if (!selectedAction || !activeConfig) return
    try {
      await resolveClaim.mutateAsync({
        id,
        action: selectedAction,
        adminNote: adminNote.trim() || undefined,
        transferTarget:
          selectedAction === CLAIM_RESOLUTION_ACTION.TRANSFER_OWNERSHIP
            ? hasAccountMismatch
              ? transferTarget
              : reporterAccountEmail
                ? CLAIM_TRANSFER_TARGET.ACCOUNT
                : CLAIM_TRANSFER_TARGET.CONTACT_EMAIL
            : undefined,
      })
      toast.success(activeConfig.success)
      setSelectedAction(null)
      setAdminNote("")
    } catch (err) {
      toast.error(toErrorMessage(err))
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          size="xs"
          onClick={() =>
            setSelectedAction(CLAIM_RESOLUTION_ACTION.TRANSFER_OWNERSHIP)
          }
        >
          Transfer
        </Button>
        <Button
          size="xs"
          variant="destructive"
          onClick={() =>
            setSelectedAction(CLAIM_RESOLUTION_ACTION.REMOVE_LISTING)
          }
        >
          Remove listing
        </Button>
        <Button
          size="xs"
          variant="outline"
          onClick={() => setSelectedAction(CLAIM_RESOLUTION_ACTION.DISMISS)}
        >
          Dismiss
        </Button>
      </div>

      <Dialog
        open={selectedAction !== null}
        onOpenChange={(open) => {
          if (!open && !resolveClaim.isPending) {
            setSelectedAction(null)
            setAdminNote("")
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{activeConfig?.title}</DialogTitle>
            <DialogDescription>{activeConfig?.description}</DialogDescription>
          </DialogHeader>

          {selectedAction === CLAIM_RESOLUTION_ACTION.TRANSFER_OWNERSHIP &&
            hasAccountMismatch && (
              <div className="flex flex-col gap-2 rounded-none border border-dashed border-amber-300 bg-amber-50/70 p-3 text-xs text-amber-950">
                <p className="font-semibold">
                  Signed-in Google email differs from unverified contact email.
                  Choose which account receives ownership:
                </p>
                <RadioGroup
                  value={transferTarget}
                  onValueChange={(val) =>
                    setTransferTarget(val as ClaimTransferTarget)
                  }
                  className="gap-2"
                >
                  <Label
                    htmlFor={`target-account-${id}`}
                    className="flex cursor-pointer items-center gap-2 font-normal"
                  >
                    <RadioGroupItem
                      id={`target-account-${id}`}
                      value={CLAIM_TRANSFER_TARGET.ACCOUNT}
                    />
                    <span>
                      Signed-in account: <strong>{reporterAccountEmail}</strong>
                    </span>
                  </Label>
                  <Label
                    htmlFor={`target-contact-${id}`}
                    className="flex cursor-pointer items-center gap-2 font-normal"
                  >
                    <RadioGroupItem
                      id={`target-contact-${id}`}
                      value={CLAIM_TRANSFER_TARGET.CONTACT_EMAIL}
                    />
                    <span>
                      Contact email account: <strong>{reporterEmail}</strong>
                    </span>
                  </Label>
                </RadioGroup>
              </div>
            )}

          <div className="grid gap-2">
            <Label htmlFor={`claim-note-${id}`}>Admin note (optional)</Label>
            <Textarea
              id={`claim-note-${id}`}
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="Internal note for the audit log..."
              rows={3}
              maxLength={1000}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={resolveClaim.isPending}
              onClick={() => setSelectedAction(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={
                selectedAction === CLAIM_RESOLUTION_ACTION.REMOVE_LISTING
                  ? "destructive"
                  : "default"
              }
              disabled={resolveClaim.isPending}
              onClick={handleConfirm}
            >
              {resolveClaim.isPending ? "Saving..." : activeConfig?.label}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
