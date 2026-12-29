import { db } from "@/db"
import {
  blogs,
  launches,
  payments,
  products,
  tools,
  type Payment,
} from "@/db/schema"
import { LaunchSlotError } from "@/db/queries/launches/book"
import type { DbClient } from "@/db/queries/listings/check-url"
import { openPurchasedPack } from "@/db/queries/payments/launch-packs"
import {
  lockListingCredit,
  takePackLaunch,
} from "@/db/queries/payments/listing-credit"
import { returnReward, spendDiscount } from "@/db/queries/rewards/use-reward"
import { resolveListingPurchase } from "@/db/queries/payments/listing-purchase"
import {
  closeRefundDue,
  lockPayment,
  recordPlanGrant,
  recordRefundDue,
  recordUnexpectedCharge,
} from "@/db/queries/payments/refunds-due"
import {
  blogIsLive,
  hasLaunched,
  isApprovedListing,
} from "@/lib/catalog/visibility"
import {
  highestTier,
  isTierUpgrade,
  resolvePaidLaunchWeek,
} from "@/utils/launches/paid-week"
import { parseRequestedWeek } from "@/utils/payments/requested-week"
import type { ISOWeekInfo } from "@/utils/iso-weeks"
import { LAUNCH_STATUS, type LaunchItemType } from "@/constants/launches"
import { SUBMISSION_STATUS } from "@/constants/moderation"
import { REFUND_DUE_KIND } from "@/constants/payments"
import { TIER, type Tier } from "@/constants/plans"
import {
  NO_PLAN_GRANTED,
  findTierAfterRefund,
  findUnpaidTier,
  parsePlanGrant,
} from "@/utils/payments/plan-grant"
import { parseRewardPayment } from "@/utils/rewards/metadata"
import type { RefundDue } from "@/utils/payments/refunds-due"
import { and, eq, inArray, isNotNull, ne, sql } from "drizzle-orm"

interface ListingRef {
  itemType: LaunchItemType
  itemId: string
}

const listingTable = (itemType: LaunchItemType) =>
  itemType === "tool" ? tools : products

const listingColumns = (table: typeof tools | typeof products) => ({
  id: table.id,
  slug: table.slug,
  name: table.name,
  status: table.status,
  tier: table.tier,
  isDeleted: table.isDeleted,
  submitterId: table.submitterId,
  launchYear: table.launchYear,
  launchWeek: table.launchWeek,
})

export interface SettledListing {
  id: string
  slug: string
  name: string
  status: string
  tier: Tier
  isDeleted: boolean
  submitterId: string | null
  launchYear: number | null
  launchWeek: number | null
}

export type ListingSettlement = { refundDue: RefundDue | null } & (
  | { outcome: "not-open" | "credit" | "listing-unavailable" }
  | {
      outcome: "applied"
      itemType: LaunchItemType
      listing: SettledListing
      blogSlug?: string
    }
)

export interface ListingUpgrade {
  itemType: LaunchItemType
  listing: SettledListing
}

export const getListingRef = ({
  toolId,
  productId,
}: Pick<Payment, "toolId" | "productId">): ListingRef | null => {
  if (toolId) return { itemType: "tool", itemId: toolId }
  if (productId) return { itemType: "product", itemId: productId }
  return null
}

export const lockListing = async (
  client: DbClient,
  { itemType, itemId }: ListingRef
): Promise<SettledListing | null> => {
  const table = listingTable(itemType)
  const [listing] = await client
    .select(listingColumns(table))
    .from(table)
    .where(eq(table.id, itemId))
    .for("update")
  return listing ?? null
}

const getOtherSucceededPayments = (
  client: DbClient,
  paymentId: string,
  { itemType, itemId }: ListingRef
) =>
  client
    .select({
      tier: payments.tier,
      metadata: payments.metadata,
      createdAt: payments.createdAt,
    })
    .from(payments)
    .where(
      and(
        itemType === "tool"
          ? eq(payments.toolId, itemId)
          : eq(payments.productId, itemId),
        eq(payments.status, "succeeded"),
        isNotNull(payments.tier),
        ne(payments.id, paymentId)
      )
    )

const updateListing = async (
  client: DbClient,
  { itemType, itemId }: ListingRef,
  tier: Tier,
  week: ISOWeekInfo | null = null
): Promise<SettledListing> => {
  const table = listingTable(itemType)
  const updatedAt = new Date()
  const isThisLaunch =
    itemType === "tool"
      ? eq(launches.toolId, itemId)
      : eq(launches.productId, itemId)

  const [listing] = await client
    .update(table)
    .set({
      tier,
      updatedAt,
      ...(week && {
        launchYear: week.isoYear,
        launchWeek: week.isoWeek,
        launchDate: week.startDate,
      }),
    })
    .where(eq(table.id, itemId))
    .returning(listingColumns(table))

  await client
    .update(launches)
    .set({
      tier,
      updatedAt,
      ...(week && {
        isoYear: week.isoYear,
        isoWeek: week.isoWeek,
        startDate: week.startDate,
        endDate: week.endDate,
        launchStatus: LAUNCH_STATUS.SCHEDULED,
      }),
    })
    .where(isThisLaunch)

  // A listing that awaited payment may already be saved in the week it was paid for.
  if (tier !== TIER.FREE) {
    await client
      .update(launches)
      .set({ launchStatus: LAUNCH_STATUS.SCHEDULED })
      .where(
        and(isThisLaunch, eq(launches.launchStatus, LAUNCH_STATUS.CANCELLED))
      )
  }

  return listing
}

// Drafts wait for the owner's review and archived posts were withdrawn, so neither may be given a
// publication date here.
export const moveLaunchBlog = async (
  client: DbClient,
  { itemType, itemId }: ListingRef,
  publishedAt: Date
): Promise<string | undefined> => {
  const [blog] = await client
    .update(blogs)
    .set({ publishedAt, status: "scheduled", updatedAt: new Date() })
    .where(
      and(
        itemType === "tool"
          ? eq(blogs.toolId, itemId)
          : eq(blogs.productId, itemId),
        eq(blogs.generationStatus, "completed"),
        inArray(blogs.status, ["scheduled", "published"])
      )
    )
    .returning({ slug: blogs.slug })
  return blog?.slug
}

// Premium+ stories wait for the owner's approval. A story scheduled under a lower plan would go live
// by itself if the later rewrite were cut off, so an upgrade holds it here. updatedAt stays as it
// is, because it marks how long a story has been in the works.
const holdUnapprovedStory = async (
  client: DbClient,
  { itemType, itemId }: ListingRef,
  now: Date
): Promise<void> => {
  await client
    .update(blogs)
    .set({ status: "draft" })
    .where(
      and(
        itemType === "tool"
          ? eq(blogs.toolId, itemId)
          : eq(blogs.productId, itemId),
        inArray(blogs.status, ["scheduled", "published"]),
        sql`(${blogIsLive(now)}) IS NOT TRUE`
      )
    )
}

const isRaisedToPremiumPlus = (current: Tier, next: Tier): boolean =>
  next === TIER.PREMIUM_PLUS && isTierUpgrade(current, next)

export const isOpenPayment = ({ status }: Pick<Payment, "status">): boolean =>
  status === "pending" || status === "failed"

const findPurchaseDoubt = (
  current: SettledListing,
  payment: Payment
): string | null => {
  if (!isTierUpgrade(current.tier, payment.tier)) {
    return `duplicate payment, the listing already had the ${current.tier} plan`
  }
  return current.status === SUBMISSION_STATUS.REJECTED
    ? "the listing was rejected"
    : null
}

// Claiming the payment and applying the purchase share one transaction. If any step throws, the
// claim rolls back too, so the provider's next delivery can repair it.
export const settleListingPayment = ({
  paymentId,
  dodoPaymentId,
  dodoCustomerId,
  now = new Date(),
}: {
  paymentId: string
  dodoPaymentId?: string
  dodoCustomerId?: string
  now?: Date
}): Promise<ListingSettlement> =>
  db.transaction(async (tx) => {
    const payment = await lockPayment(tx, paymentId)
    if (!isOpenPayment(payment)) {
      return {
        outcome: "not-open",
        refundDue: await recordUnexpectedCharge(tx, payment, dodoPaymentId),
      }
    }

    await tx
      .update(payments)
      .set({
        status: "succeeded",
        updatedAt: new Date(),
        ...(dodoPaymentId && { dodoPaymentId }),
        ...(dodoCustomerId && { dodoCustomerId }),
      })
      .where(eq(payments.id, paymentId))

    const rewardId = parseRewardPayment(payment.metadata)?.rewardId
    const isDiscountSpent =
      !rewardId ||
      (await spendDiscount(tx, {
        rewardId,
        userId: payment.userId,
        paymentId,
        target: getListingRef(payment),
        now,
      }))
    return applyListingPayment(tx, {
      payment,
      dodoPaymentId,
      isDiscountSpent,
      now,
    })
  })

// Gives a paid plan and its launch week to the listing. The payment is already marked as paid.
const applyListingPayment = async (
  tx: DbClient,
  {
    payment,
    dodoPaymentId,
    isDiscountSpent = true,
    now,
  }: {
    payment: Payment
    dodoPaymentId?: string
    isDiscountSpent?: boolean
    now: Date
  }
): Promise<ListingSettlement> => {
  const ref = getListingRef(payment)
  if (!ref) {
    await openPurchasedPack(tx, payment, now)
    return { outcome: "credit", refundDue: null }
  }

  const current = await lockListing(tx, ref)
  if (!current || current.isDeleted) {
    const refundDue = await recordRefundDue(tx, payment, {
      chargeId: dodoPaymentId,
      reason: "the listing was deleted",
    })
    await recordPlanGrant(tx, payment.id, NO_PLAN_GRANTED)
    return { outcome: "listing-unavailable", refundDue }
  }

  const others = await getOtherSucceededPayments(tx, payment.id, ref)
  // Events can arrive out of order. The week from the newest checkout is the buyer's latest choice.
  const hasNewerWeekChoice = others.some(
    (other) =>
      other.createdAt > payment.createdAt &&
      parseRequestedWeek(other.metadata) !== null
  )

  const week = resolvePaidLaunchWeek({
    requested: hasNewerWeekChoice ? null : parseRequestedWeek(payment.metadata),
    saved:
      current.launchYear && current.launchWeek
        ? { year: current.launchYear, week: current.launchWeek }
        : null,
    isPublic: isApprovedListing(current) && hasLaunched(current, now),
    now,
  })

  const listing = await updateListing(
    tx,
    ref,
    highestTier(current.tier, payment.tier),
    week
  )
  const blogSlug = week
    ? await moveLaunchBlog(tx, ref, week.startDate)
    : undefined
  if (isRaisedToPremiumPlus(current.tier, listing.tier)) {
    await holdUnapprovedStory(tx, ref, now)
  }

  const doubt =
    findPurchaseDoubt(current, payment) ??
    (isDiscountSpent
      ? null
      : "the reward discount was already used or cancelled")
  const refundDue = doubt
    ? await recordRefundDue(tx, payment, {
        chargeId: dodoPaymentId,
        kind: REFUND_DUE_KIND.CHECK,
        reason: doubt,
      })
    : null
  if (!doubt) await closeRefundDue(tx, payment, dodoPaymentId)
  await recordPlanGrant(tx, payment.id, {
    granted: true,
    unpaidTier: findUnpaidTier(current.tier, others),
  })

  return {
    outcome: "applied",
    itemType: ref.itemType,
    listing,
    blogSlug,
    refundDue,
  }
}

// Pays for a listing with one launch from the maker's pack.
export const applyPackLaunch = ({
  packPaymentId,
  userId,
  itemType,
  itemId,
  launchYear,
  launchWeek,
  now = new Date(),
}: ListingRef & {
  packPaymentId: string
  userId: string
  launchYear?: number
  launchWeek?: number
  now?: Date
}): Promise<ListingSettlement> =>
  db.transaction(async (tx) => {
    const credit = await lockListingCredit({
      paymentId: packPaymentId,
      userId,
      client: tx,
      now,
    })
    if (!credit?.isFromPack) {
      throw new LaunchSlotError("Launch pack not found.", 404)
    }
    await lockListing(tx, { itemType, itemId })
    const requestedWeek = await resolveListingPurchase({
      userId,
      itemType,
      itemId,
      tier: credit.tier,
      launchYear,
      launchWeek,
      client: tx,
    })
    const payment = await takePackLaunch({
      credit,
      userId,
      itemType,
      itemId,
      requestedWeek,
      client: tx,
    })
    return applyListingPayment(tx, { payment, now })
  })

// The plan the listing holds without any payment, read before the payment being settled adds its own.
export const getUnpaidTier = async (
  client: DbClient,
  paymentId: string,
  ref: ListingRef
): Promise<Tier> => {
  const current = await lockListing(client, ref)
  if (!current) return TIER.FREE
  return findUnpaidTier(
    current.tier,
    await getOtherSucceededPayments(client, paymentId, ref)
  )
}

// Gives a listing the plan bonus that comes with an ad. Returns null when the listing is missing
// or already has that plan or a higher one.
export const applyListingBonusTier = async (
  client: DbClient,
  { tier, ...ref }: ListingRef & { tier: Tier }
): Promise<ListingUpgrade | null> => {
  const current = await lockListing(client, ref)
  if (!current || !isTierUpgrade(current.tier, tier)) return null

  const listing = await updateListing(client, ref, tier)
  if (isRaisedToPremiumPlus(current.tier, tier)) {
    await holdUnapprovedStory(client, ref, new Date())
  }
  return { itemType: ref.itemType, listing }
}

// The listing keeps its week and falls back to the best plan it has from another payment or without
// one. Returns null when no plan changed hands.
const endPlan = async (
  tx: DbClient,
  payment: Payment
): Promise<ListingUpgrade | null> => {
  const ref = getListingRef(payment)
  if (!ref || !payment.tier || payment.status !== "succeeded") return null
  if (parsePlanGrant(payment.metadata)?.granted === false) return null
  const current = await lockListing(tx, ref)
  if (!current) return null

  const others = await getOtherSucceededPayments(tx, payment.id, ref)
  const tier = findTierAfterRefund(current.tier, payment, others)
  return {
    itemType: ref.itemType,
    listing: await updateListing(tx, ref, tier),
  }
}

const returnUsedReward = async (
  tx: DbClient,
  { id, status, metadata }: Payment
): Promise<void> => {
  const reward = parseRewardPayment(metadata)
  if (reward && status === "succeeded") {
    await returnReward(tx, { paymentId: id, reward })
  }
}

// Returns null for a replay, or for a payment that never granted a plan.
export const refundPayment = ({
  paymentId,
  dodoPaymentId,
  isPartial = false,
}: {
  paymentId: string
  dodoPaymentId?: string
  isPartial?: boolean
}): Promise<ListingUpgrade | null> =>
  db.transaction(async (tx) => {
    const payment = await lockPayment(tx, paymentId)
    if (!isPartial) await closeRefundDue(tx, payment, dodoPaymentId)
    if (payment.status === "refunded") return null

    await tx
      .update(payments)
      .set({
        status: "refunded",
        updatedAt: new Date(),
        ...(dodoPaymentId && { dodoPaymentId }),
      })
      .where(eq(payments.id, paymentId))

    await returnUsedReward(tx, payment)
    return endPlan(tx, payment)
  })

// A rejected listing gives its free launch back to the maker. A paid plan stays, because the maker
// can fix the listing and send it again or ask for a refund.
export const returnFreeLaunch = async (
  tx: DbClient,
  { itemType, itemId }: ListingRef
): Promise<void> => {
  const zeroPayments = await tx
    .select()
    .from(payments)
    .where(
      and(
        itemType === "tool"
          ? eq(payments.toolId, itemId)
          : eq(payments.productId, itemId),
        eq(payments.status, "succeeded"),
        eq(payments.amount, 0)
      )
    )
    .for("update")
  for (const payment of zeroPayments) {
    if (!parseRewardPayment(payment.metadata)?.packPaymentId) continue
    await tx
      .update(payments)
      .set({ status: "refunded", updatedAt: new Date() })
      .where(eq(payments.id, payment.id))
    await returnUsedReward(tx, payment)
    await endPlan(tx, payment)
  }
}
