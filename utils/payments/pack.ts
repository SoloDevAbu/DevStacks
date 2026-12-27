import { LAUNCH_PACK } from "@/constants/launch-pack"
import { parseMetadata } from "@/utils/payments/metadata"
import { z } from "zod"

// Stored at checkout, so a later change to the offer doesn't change what a buyer paid for.
const packPurchaseSchema = z.object({
  tier: z.literal(LAUNCH_PACK.tier),
  launches: z.number().int().positive(),
  validMonths: z.number().int().positive(),
})

export type PackPurchase = z.infer<typeof packPurchaseSchema>

export const buildPackPurchase = (): PackPurchase => ({
  tier: LAUNCH_PACK.tier,
  launches: LAUNCH_PACK.launches,
  validMonths: LAUNCH_PACK.validMonths,
})

// Null for a payment that didn't buy a pack.
export const parsePackPurchase = (
  metadata: string | null
): PackPurchase | null =>
  packPurchaseSchema.safeParse(parseMetadata(metadata).packPurchase).data ??
  null

export const getPackExpiry = (
  boughtAt: Date,
  { validMonths }: Pick<PackPurchase, "validMonths">
): Date => {
  const expiry = new Date(boughtAt)
  expiry.setUTCMonth(expiry.getUTCMonth() + validMonths)
  return expiry
}
