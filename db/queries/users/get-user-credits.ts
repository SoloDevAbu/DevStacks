import { db } from "@/db"
import { getLaunchPackBalance, type LaunchPackBalance } from "@/db/queries/payments/launch-packs"
import { payments } from "@/db/schema"
import { and, desc, eq, isNotNull, isNull } from "drizzle-orm"
import type { Tier } from "@/constants/plans"

export interface UserListingCredit {
  // The payment to launch with.
  id: string
  tier: Tier
  // Set when the credit is one launch from a pack.
  pack: LaunchPackBalance | null
}

export const getUserAvailableListingCredit = async (
  userId: string
): Promise<UserListingCredit | null> => {
  const [credit] = await db
    .select({
      id: payments.id,
      tier: payments.tier,
    })
    .from(payments)
    .where(
      and(
        eq(payments.userId, userId),
        eq(payments.paymentType, "listing"),
        eq(payments.status, "succeeded"),
        isNotNull(payments.tier),
        isNull(payments.toolId),
        isNull(payments.productId)
      )
    )
    .orderBy(desc(payments.createdAt))
    .limit(1)

  if (credit?.tier) return { id: credit.id, tier: credit.tier, pack: null }

  const pack = await getLaunchPackBalance(userId)
  return pack && { id: pack.nextPaymentId, tier: pack.tier, pack }
}
