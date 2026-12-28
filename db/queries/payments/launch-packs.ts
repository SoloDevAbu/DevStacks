import { db } from "@/db"
import { launchPacks, payments, type Payment } from "@/db/schema"
import type { DbClient } from "@/db/queries/listings/check-url"
import type { Tier } from "@/constants/plans"
import { parseRewardPayment } from "@/utils/rewards/metadata"
import { getPackExpiry, parsePackPurchase } from "@/utils/payments/pack"
import { and, asc, eq, gt, lt } from "drizzle-orm"

export interface LaunchPackBalance {
  // The pack the next launch comes from: the one that expires first.
  nextPaymentId: string
  tier: Tier
  left: number
  total: number
  expiresAt: Date
  // The next launch is a free one that comments earned.
  isReward: boolean
}

// Opens the pack a settled payment bought. Does nothing for a payment that bought something else, or
// when the pack is already there.
export const openPurchasedPack = async (
  client: DbClient,
  { id, userId, metadata }: Pick<Payment, "id" | "userId" | "metadata">,
  now: Date
): Promise<void> => {
  const purchase = parsePackPurchase(metadata)
  if (!purchase) return
  await client
    .insert(launchPacks)
    .values({
      paymentId: id,
      userId,
      tier: purchase.tier,
      launchesTotal: purchase.launches,
      expiresAt: getPackExpiry(now, purchase),
    })
    .onConflictDoNothing()
}

// Packs with launches left. A refunded pack drops out because its payment no longer counts as paid.
export const getLaunchPackBalance = async (
  userId: string,
  now: Date = new Date()
): Promise<LaunchPackBalance | null> => {
  const packs = await db
    .select({
      paymentId: launchPacks.paymentId,
      tier: launchPacks.tier,
      total: launchPacks.launchesTotal,
      used: launchPacks.launchesUsed,
      expiresAt: launchPacks.expiresAt,
      metadata: payments.metadata,
    })
    .from(launchPacks)
    .innerJoin(payments, eq(payments.id, launchPacks.paymentId))
    .where(
      and(
        eq(launchPacks.userId, userId),
        eq(payments.status, "succeeded"),
        gt(launchPacks.expiresAt, now),
        lt(launchPacks.launchesUsed, launchPacks.launchesTotal)
      )
    )
    .orderBy(asc(launchPacks.expiresAt))
  const [next] = packs
  if (!next) return null

  return {
    nextPaymentId: next.paymentId,
    tier: next.tier,
    left: packs.reduce((sum, { total, used }) => sum + total - used, 0),
    total: packs.reduce((sum, { total }) => sum + total, 0),
    expiresAt: next.expiresAt,
    isReward: parseRewardPayment(next.metadata) !== null,
  }
}
