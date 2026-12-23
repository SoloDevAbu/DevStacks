"use client"

import { ConfirmButton } from "@/components/admin/confirm-button"
import { toast } from "@/components/ui/toast"
import { useCloseRefundMark } from "@/hooks/admin/use-admin"
import type { RefundMarkCloseInput } from "@/lib/validation/admin"
import { toErrorMessage } from "@/utils/admin/format"

export const CloseRefundMarkButton = (mark: RefundMarkCloseInput) => {
  const closeMark = useCloseRefundMark()

  const runClose = async () => {
    try {
      const { closed } = await closeMark.mutateAsync(mark)
      toast.success(closed ? "Mark closed. No money was refunded." : "This mark was already closed.")
    } catch (err) {
      toast.error(toErrorMessage(err))
    }
  }

  return (
    <ConfirmButton
      variant="outline"
      size="sm"
      disabled={closeMark.isPending}
      title="Close this mark?"
      warning="This only removes the mark and adds an entry to the audit log. It does not refund the charge, contact Dodo or change the listing's plan. The mark can't be brought back."
      confirmLabel="Close mark"
      onConfirm={runClose}
    >
      {closeMark.isPending ? "Closing…" : "Close mark"}
    </ConfirmButton>
  )
}
