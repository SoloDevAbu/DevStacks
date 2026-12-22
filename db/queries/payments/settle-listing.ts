import { db } from "@/db"
import {
  blogs,
  launches,
  payments,
  products,
  tools,
  type Payment,
} from "@/db/schema"
import type { DbClient } from "@/db/queries/listings/check-url"
import { hasLaunched, isApprovedListing } from "@/lib/catalog/visibility"
import {
  highestTier,
  isTierUpgrade,
  parseRequestedWeek,
  resolvePaidLaunchWeek,
} from "@/utils/launches/paid-week"
import type { ISOWeekInfo } from "@/utils/iso-weeks"
import type { LaunchItemType } from "@/constants/launches"
import type { Tier } from "@/constants/plans"
import { and, eq, inArray, isNotNull, ne } from "drizzle-orm"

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
  launchYear: number | null
  launchWeek: number | null
}

export type ListingSettlement =
  | { outcome: "already-settled" }
  | { outcome: "credit" }
  | { outcome: "listing-unavailable" }
  | {
      outcome: "applied"
      itemType: LaunchItemType
      listing: SettledListing
      blogSlug?: string
      isDuplicate: boolean
    }

export interface ListingRefund {
  itemType: LaunchItemType
  listing: SettledListing
}

const getListingRef = ({
  toolId,
  productId,
}: Pick<Payment, "toolId" | "productId">): ListingRef | null => {
  if (toolId) return { itemType: "tool", itemId: toolId }
  if (productId) return { itemType: "product", itemId: productId }
  return null
}

const lockListing = async (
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
        launchStatus: "scheduled" as const,
      }),
    })
    .where(
      itemType === "tool"
        ? eq(launches.toolId, itemId)
        : eq(launches.productId, itemId)
    )

  return listing
}

// Drafts wait for the owner's review and archived posts were withdrawn, so neither may be given a
// publication date here.
const moveLaunchBlog = async (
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
    const [payment] = await tx
      .update(payments)
      .set({
        status: "succeeded",
        updatedAt: new Date(),
        ...(dodoPaymentId && { dodoPaymentId }),
        ...(dodoCustomerId && { dodoCustomerId }),
      })
      .where(
        and(
          eq(payments.id, paymentId),
          eq(payments.paymentType, "listing"),
          inArray(payments.status, ["pending", "failed"])
        )
      )
      .returning()

    if (!payment) return { outcome: "already-settled" }

    const ref = getListingRef(payment)
    if (!ref) return { outcome: "credit" }

    const current = await lockListing(tx, ref)
    if (!current || current.isDeleted) return { outcome: "listing-unavailable" }

    const others = await getOtherSucceededPayments(tx, payment.id, ref)
    // Events can arrive out of order. The week from the newest checkout is the buyer's latest choice.
    const hasNewerWeekChoice = others.some(
      (other) =>
        other.createdAt > payment.createdAt &&
        parseRequestedWeek(other.metadata) !== null
    )

    const week = resolvePaidLaunchWeek({
      requested: hasNewerWeekChoice
        ? null
        : parseRequestedWeek(payment.metadata),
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

    return {
      outcome: "applied",
      itemType: ref.itemType,
      listing,
      blogSlug,
      isDuplicate: !isTierUpgrade(current.tier, payment.tier),
    }
  })

// Gives a listing the plan bonus that comes with an ad. Returns null when the listing is missing
// or already has that plan or a higher one.
export const applyListingBonusTier = ({
  tier,
  ...ref
}: ListingRef & { tier: Tier }): Promise<SettledListing | null> =>
  db.transaction(async (tx) => {
    const current = await lockListing(tx, ref)
    if (!current || !isTierUpgrade(current.tier, tier)) return null
    return updateListing(tx, ref, tier)
  })

// The listing keeps its week and falls back to the best plan another payment still covers.
// Returns null when no plan changed hands: a replay, or a payment that never granted one.
export const refundPayment = ({
  paymentId,
  dodoPaymentId,
}: {
  paymentId: string
  dodoPaymentId?: string
}): Promise<ListingRefund | null> =>
  db.transaction(async (tx) => {
    const [payment] = await tx
      .select()
      .from(payments)
      .where(eq(payments.id, paymentId))
      .for("update")

    if (!payment || payment.status === "refunded") return null

    await tx
      .update(payments)
      .set({
        status: "refunded",
        updatedAt: new Date(),
        ...(dodoPaymentId && { dodoPaymentId }),
      })
      .where(eq(payments.id, paymentId))

    const ref = getListingRef(payment)
    if (!ref || !payment.tier || payment.status !== "succeeded") return null
    if (!(await lockListing(tx, ref))) return null

    const others = await getOtherSucceededPayments(tx, payment.id, ref)
    const tier = highestTier(...others.map((other) => other.tier))
    return {
      itemType: ref.itemType,
      listing: await updateListing(tx, ref, tier),
    }
  })
