import { payments } from "@/db/schema"
import { LaunchSlotError } from "@/db/queries/launches/book"
import type { DbClient } from "@/db/queries/listings/check-url"
import type { Tier } from "@/constants/plans"
import type { LaunchItemType } from "@/constants/launches"
import { and, eq } from "drizzle-orm"

export interface ListingCredit {
  id: string
  tier: Tier
}

// Must run inside the transaction that creates the listing: the row lock makes a second request
// with the same credit wait, then see that it is already attached.
export const lockListingCredit = async ({
  paymentId,
  userId,
  client,
}: {
  paymentId?: string
  userId?: string | null
  client: DbClient
}): Promise<ListingCredit | null> => {
  if (!paymentId || !userId) return null

  const [payment] = await client
    .select({
      id: payments.id,
      tier: payments.tier,
      toolId: payments.toolId,
      productId: payments.productId,
    })
    .from(payments)
    .where(
      and(
        eq(payments.id, paymentId),
        eq(payments.userId, userId),
        eq(payments.status, "succeeded"),
        eq(payments.paymentType, "listing")
      )
    )
    .for("update")

  if (!payment?.tier) return null
  if (payment.toolId || payment.productId) {
    throw new LaunchSlotError(
      "This launch credit has already been used for another listing.",
      409
    )
  }
  return { id: payment.id, tier: payment.tier }
}

export const attachListingCredit = async ({
  creditId,
  itemType,
  itemId,
  client,
}: {
  creditId: string
  itemType: LaunchItemType
  itemId: string
  client: DbClient
}): Promise<void> => {
  await client
    .update(payments)
    .set({
      ...(itemType === "tool" ? { toolId: itemId } : { productId: itemId }),
      updatedAt: new Date(),
    })
    .where(eq(payments.id, creditId))
}
