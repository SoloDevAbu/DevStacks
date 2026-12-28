import { parseMetadata } from "@/utils/payments/metadata"
import { z } from "zod"

const rewardPaymentSchema = z.object({
  rewardId: z.uuid(),
  // Set on the payment of a free launch, and names the pack row the launch came from.
  packPaymentId: z.uuid().optional(),
})

export type RewardPayment = z.infer<typeof rewardPaymentSchema>

// Null for a payment that no reward was used on.
export const parseRewardPayment = (
  metadata: string | null
): RewardPayment | null =>
  rewardPaymentSchema.safeParse(parseMetadata(metadata)).data ?? null
