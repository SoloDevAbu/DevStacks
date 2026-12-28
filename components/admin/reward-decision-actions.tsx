"use client"

import { ConfirmButton } from "@/components/admin/confirm-button"
import { toast } from "@/components/ui/toast"
import { REWARD_DECISION, type RewardDecision } from "@/constants/rewards"
import { useDecideReward } from "@/hooks/admin/use-admin"
import { toErrorMessage } from "@/utils/admin/format"
import { adminRowActions } from "@/utils/admin/styles"

export const RewardDecisionActions = ({ id }: { id: string }) => {
  const decide = useDecideReward()

  const run = async (decision: RewardDecision) => {
    try {
      await decide.mutateAsync({ id, decision })
      toast.success(
        decision === REWARD_DECISION.APPROVE
          ? "Free launch given. It is in their dashboard now."
          : "Free launch declined."
      )
    } catch (err) {
      toast.error(toErrorMessage(err))
    }
  }

  return (
    <div className={adminRowActions}>
      <ConfirmButton
        size="sm"
        disabled={decide.isPending}
        title="Approve"
        warning={null}
        confirmLabel="Approve"
        onConfirm={() => run(REWARD_DECISION.APPROVE)}
      >
        Approve
      </ConfirmButton>
      <ConfirmButton
        variant="outline"
        size="sm"
        disabled={decide.isPending}
        title="Decline this free launch?"
        warning="They start again from week 1. A discount they still hold stays theirs. No email is sent."
        confirmLabel="Decline"
        onConfirm={() => run(REWARD_DECISION.DECLINE)}
      >
        Decline
      </ConfirmButton>
    </div>
  )
}
