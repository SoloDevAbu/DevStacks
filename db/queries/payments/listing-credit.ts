import { launchPacks, payments } from "@/db/schema"
import {
  SITE_ALREADY_REWARDED,
  spendFreeLaunch,
} from "@/db/queries/rewards/use-reward"
import { parseRewardPayment } from "@/utils/rewards/metadata"
import { LaunchSlotError } from "@/db/queries/launches/book"
import type { Payment } from "@/db/schema"
import type { RequestedWeek } from "@/utils/launches/paid-week"
import type { DbClient } from "@/db/queries/listings/check-url"
import type { Tier } from "@/constants/plans"
import type { LaunchItemType } from "@/constants/launches"
import { and, eq, sql } from "drizzle-orm"

const listingColumn = (itemType: LaunchItemType, itemId: string) =>
  itemType === "tool" ? { toolId: itemId } : { productId: itemId }

export interface ListingCredit {
  id: string
  tier: Tier
  // The credit is one launch from a pack, so taking it leaves the rest of the pack.
  isFromPack: boolean
  // The pack holds a free launch that comments earned.
  rewardId?: string
}

const lockPackLaunch = async (
  { id: paymentId, metadata }: Pick<Payment, "id" | "metadata">,
  client: DbClient,
  now: Date
): Promise<ListingCredit | null> => {
  const [pack] = await client
    .select()
    .from(launchPacks)
    .where(eq(launchPacks.paymentId, paymentId))
    .for("update")
  if (!pack) return null
  if (pack.launchesUsed >= pack.launchesTotal) {
    throw new LaunchSlotError(
      "Every launch in this pack has been used.",
      409
    )
  }
  if (pack.expiresAt <= now) {
    throw new LaunchSlotError("This launch pack has expired.", 409)
  }
  return {
    id: paymentId,
    tier: pack.tier,
    isFromPack: true,
    rewardId: parseRewardPayment(metadata)?.rewardId,
  }
}

// Must run inside the transaction that creates the listing: the row lock makes a second request
// with the same credit wait, then see that it is already attached.
export const lockListingCredit = async ({
  paymentId,
  userId,
  client,
  now = new Date(),
}: {
  paymentId?: string
  userId?: string | null
  client: DbClient
  now?: Date
}): Promise<ListingCredit | null> => {
  if (!paymentId || !userId) return null

  const [payment] = await client
    .select({
      id: payments.id,
      tier: payments.tier,
      toolId: payments.toolId,
      productId: payments.productId,
      metadata: payments.metadata,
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

  if (!payment) return null
  if (!payment.tier) return lockPackLaunch(payment, client, now)
  if (payment.toolId || payment.productId) {
    throw new LaunchSlotError(
      "This launch credit has already been used for another listing.",
      409
    )
  }
  return { id: payment.id, tier: payment.tier, isFromPack: false }
}

// Takes one launch from a pack and records it as the listing's own payment. The caller holds the
// pack's lock from lockListingCredit.
export const takePackLaunch = async ({
  credit,
  userId,
  itemType,
  itemId,
  requestedWeek,
  client,
}: {
  credit: ListingCredit
  userId: string
  itemType: LaunchItemType
  itemId: string
  requestedWeek?: RequestedWeek | null
  client: DbClient
}): Promise<Payment> => {
  const { rewardId } = credit
  if (
    rewardId &&
    !(await spendFreeLaunch(client, { rewardId, target: { itemType, itemId } }))
  ) {
    throw new LaunchSlotError(SITE_ALREADY_REWARDED, 409)
  }
  await client
    .update(launchPacks)
    .set({ launchesUsed: sql`${launchPacks.launchesUsed} + 1` })
    .where(eq(launchPacks.paymentId, credit.id))
  const [payment] = await client
    .insert(payments)
    .values({
      userId,
      paymentType: "listing",
      tier: credit.tier,
      ...listingColumn(itemType, itemId),
      amount: 0,
      status: "succeeded",
      metadata: JSON.stringify({
        packPaymentId: credit.id,
        ...(rewardId && { rewardId }),
        ...(requestedWeek && { requestedWeek }),
      }),
    })
    .returning()
  return payment
}

export const attachListingCredit = async ({
  credit,
  userId,
  itemType,
  itemId,
  client,
}: {
  credit: ListingCredit
  userId: string
  itemType: LaunchItemType
  itemId: string
  client: DbClient
}): Promise<void> => {
  if (credit.isFromPack) {
    await takePackLaunch({ credit, userId, itemType, itemId, client })
    return
  }
  await client
    .update(payments)
    .set({ ...listingColumn(itemType, itemId), updatedAt: new Date() })
    .where(eq(payments.id, credit.id))
}
