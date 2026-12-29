import { db } from "@/db"
import { launchPacks, products, rewards, tools } from "@/db/schema"
import type { DbClient } from "@/db/queries/listings/check-url"
import { getRecentRewards, lockRewards } from "@/db/queries/rewards/state"
import type { LaunchItemType } from "@/constants/launches"
import {
  FREE_LAUNCH_PERCENT,
  REWARD_RULES,
  REWARD_STATUS,
  REWARD_TIER,
  getRewardDiscountCode,
  getRewardPriceInCents,
} from "@/constants/rewards"
import type { Tier } from "@/constants/plans"
import { getSiteKey } from "@/utils/rewards/comment"
import type { RewardPayment } from "@/utils/rewards/metadata"
import { addDays, getHeldReward, isDiscountUsable } from "@/utils/rewards/progress"
import { and, eq, gt, lt, ne, sql } from "drizzle-orm"

export class RewardUnavailableError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "RewardUnavailableError"
  }
}

interface RewardTarget {
  itemType: LaunchItemType
  itemId: string
}

export const SITE_ALREADY_REWARDED =
  "This website already used a reward in the last 3 months."

const readSiteKey = async (
  client: DbClient,
  { itemType, itemId }: RewardTarget
): Promise<string | null> => {
  const table = itemType === "tool" ? tools : products
  const [listing] = await client
    .select({ websiteUrl: table.websiteUrl })
    .from(table)
    .where(eq(table.id, itemId))
  return listing ? getSiteKey(listing.websiteUrl) : null
}

const isSiteRewarded = async (
  client: DbClient,
  siteKey: string | null,
  now: Date
): Promise<boolean> => {
  if (!siteKey) return false
  const [used] = await client
    .select({ id: rewards.id })
    .from(rewards)
    .where(
      and(
        eq(rewards.siteKey, siteKey),
        eq(rewards.status, REWARD_STATUS.USED),
        gt(rewards.usedAt, addDays(now, -REWARD_RULES.REPEAT_DAYS))
      )
    )
    .limit(1)
  return Boolean(used)
}

export interface CheckoutDiscount {
  rewardId: string
  amount: number
  code: string
}

// Checks the discount before a checkout opens. It counts as used only once the payment lands.
export const resolveCheckoutDiscount = async ({
  userId,
  rewardId,
  tier,
  itemType,
  itemId,
  now = new Date(),
}: {
  userId: string
  rewardId: string
  tier: Tier
  itemType?: LaunchItemType
  itemId?: string
  now?: Date
}): Promise<CheckoutDiscount> => {
  const held = getHeldReward(await getRecentRewards(db, userId), now)
  if (
    tier !== REWARD_TIER ||
    !itemType ||
    !itemId ||
    held?.id !== rewardId ||
    !isDiscountUsable(held, now)
  ) {
    throw new RewardUnavailableError(
      "Your discount can't be used here any more. You can still pay the full price."
    )
  }
  const siteKey = await readSiteKey(db, { itemType, itemId })
  if (await isSiteRewarded(db, siteKey, now)) {
    throw new RewardUnavailableError(
      `${SITE_ALREADY_REWARDED} You can still pay the full price.`
    )
  }
  const code = getRewardDiscountCode(held.percentOff)
  if (!code) {
    console.error(`Missing Dodo discount code for ${held.percentOff}%`)
    throw new RewardUnavailableError(
      "Your discount can't be applied right now, and you have not been charged. Try again later, or pay the full price."
    )
  }
  return { rewardId, amount: getRewardPriceInCents(held.percentOff), code }
}

// Marks a paid discount as used, which starts the weeks again. False when it was already used or
// cancelled, for example when two checkouts opened with one discount are both paid.
export const spendDiscount = async (
  client: DbClient,
  {
    rewardId,
    userId,
    paymentId,
    target,
    now,
  }: {
    rewardId: string
    userId: string
    paymentId: string
    target: RewardTarget | null
    now: Date
  }
): Promise<boolean> => {
  await lockRewards(client, userId)
  const isMine = eq(rewards.userId, userId)
  const isActive = eq(rewards.status, REWARD_STATUS.ACTIVE)
  const used = await client
    .update(rewards)
    .set({
      status: REWARD_STATUS.USED,
      usedAt: now,
      paymentId,
      siteKey: target && (await readSiteKey(client, target)),
    })
    .where(and(eq(rewards.id, rewardId), isMine, isActive))
    .returning({ id: rewards.id })
  if (used.length === 0) return false

  await client
    .update(rewards)
    .set({ status: REWARD_STATUS.REPLACED })
    .where(and(isMine, isActive, lt(rewards.percentOff, FREE_LAUNCH_PERCENT)))
  return true
}

// Marks a free launch as used. False when its website already had a reward.
export const spendFreeLaunch = async (
  client: DbClient,
  {
    rewardId,
    target,
    now = new Date(),
  }: { rewardId: string; target: RewardTarget; now?: Date }
): Promise<boolean> => {
  const siteKey = await readSiteKey(client, target)
  // Two accounts can't take rewards for one website at the same moment.
  await client.execute(
    sql`SELECT pg_advisory_xact_lock(hashtext(${`reward_site:${siteKey}`}))`
  )
  if (await isSiteRewarded(client, siteKey, now)) return false
  await client
    .update(rewards)
    .set({ status: REWARD_STATUS.USED, usedAt: now, siteKey })
    .where(eq(rewards.id, rewardId))
  return true
}

// Gives a used reward back with its full time, after a refund or a rejected free launch. The
// payment must be the one it was used on, so refunding a double charge gives nothing back.
export const returnReward = async (
  client: DbClient,
  {
    paymentId,
    reward: { rewardId, packPaymentId },
    now = new Date(),
  }: { paymentId: string; reward: RewardPayment; now?: Date }
): Promise<void> => {
  const expiresAt = addDays(
    now,
    packPaymentId ? REWARD_RULES.FREE_LAUNCH_DAYS : REWARD_RULES.DISCOUNT_DAYS
  )
  const returned = await client
    .update(rewards)
    .set({
      status: REWARD_STATUS.ACTIVE,
      expiresAt,
      usedAt: null,
      siteKey: null,
      ...(!packPaymentId && { paymentId: null }),
    })
    .where(
      and(
        eq(rewards.id, rewardId),
        eq(rewards.paymentId, packPaymentId ?? paymentId),
        eq(rewards.status, REWARD_STATUS.USED)
      )
    )
    .returning({ id: rewards.id })
  if (returned.length === 0 || !packPaymentId) return

  await client
    .update(launchPacks)
    .set({ launchesUsed: 0, expiresAt })
    .where(
      and(
        eq(launchPacks.paymentId, packPaymentId),
        ne(launchPacks.launchesUsed, 0)
      )
    )
}
