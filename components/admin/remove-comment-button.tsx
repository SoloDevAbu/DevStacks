"use client"

import { ConfirmButton } from "@/components/admin/confirm-button"
import { toast } from "@/components/ui/toast"
import type { ItemKind } from "@/constants/items"
import { useRemoveComment } from "@/hooks/admin/use-admin"
import { toErrorMessage } from "@/utils/admin/format"

export const RemoveCommentButton = (comment: { itemType: ItemKind; id: string }) => {
  const removeComment = useRemoveComment()

  const runRemove = async () => {
    try {
      const { cancelledRewards } = await removeComment.mutateAsync(comment)
      toast.success(
        "Comment removed",
        cancelledRewards > 0
          ? `Rewards cancelled: ${cancelledRewards}.`
          : "No reward was cancelled."
      )
    } catch (err) {
      toast.error(toErrorMessage(err))
    }
  }

  return (
    <ConfirmButton
      variant="outline"
      size="sm"
      disabled={removeComment.isPending}
      title="Remove this comment?"
      warning="It disappears from the site for good. If its week then has fewer than 3 comments that count, the reward for that week and the weeks built on it are cancelled, unless they were already used."
      confirmLabel="Remove comment"
      onConfirm={runRemove}
    >
      {removeComment.isPending ? "Removing…" : "Remove"}
    </ConfirmButton>
  )
}
