import { db } from "@/db"
import {
  ads,
  blogs,
  launches,
  listingClaims,
  listingRevisions,
  products,
  tools,
  users,
} from "@/db/schema"
import { and, asc, count, desc, eq, inArray, sql } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"
import {
  CLAIM_RESOLUTION_ACTION,
  CLAIM_STATUS,
  CLAIM_TRANSFER_TARGET,
  type ClaimResolutionAction,
  type ClaimStatus,
  type ClaimTransferTarget,
} from "@/constants/claims"
import { ADMIN_PAGE_SIZE, SUBMISSION_STATUS } from "@/constants/moderation"

export class ClaimResolutionError extends Error {
  readonly status: number

  constructor(message: string, status = 409) {
    super(message)
    this.name = "ClaimResolutionError"
    this.status = status
  }
}

const productOwners = alias(users, "product_owners")
const toolOwners = alias(users, "tool_owners")
const claimantAccounts = alias(users, "claimant_accounts")
const resolvers = alias(users, "resolvers")

export const countPendingClaims = async () => {
  const [row] = await db
    .select({ value: count() })
    .from(listingClaims)
    .where(eq(listingClaims.status, CLAIM_STATUS.PENDING))
  return row?.value ?? 0
}

export const getAdminClaims = async ({
  status = CLAIM_STATUS.PENDING,
  page = 1,
  pageSize = ADMIN_PAGE_SIZE,
}: {
  status?: ClaimStatus
  page?: number
  pageSize?: number
} = {}) => {
  const where = eq(listingClaims.status, status)
  const [rows, [total]] = await Promise.all([
    db
      .select({
        id: listingClaims.id,
        itemType: listingClaims.itemType,
        productId: listingClaims.productId,
        toolId: listingClaims.toolId,
        websiteUrl: listingClaims.websiteUrl,
        normalizedWebsiteUrl: listingClaims.normalizedWebsiteUrl,
        reporterUserId: listingClaims.reporterUserId,
        reporterEmail: listingClaims.reporterEmail,
        reporterAccountEmail: claimantAccounts.email,
        reporterAccountName: claimantAccounts.name,
        reporterAccountVerified: claimantAccounts.emailVerified,
        reason: listingClaims.reason,
        proofDetails: listingClaims.proofDetails,
        status: listingClaims.status,
        adminNote: listingClaims.adminNote,
        createdAt: listingClaims.createdAt,
        resolvedAt: listingClaims.resolvedAt,
        productName: products.name,
        productSlug: products.slug,
        productStatus: products.status,
        toolName: tools.name,
        toolSlug: tools.slug,
        toolStatus: tools.status,
        productOwnerEmail: productOwners.email,
        productOwnerName: productOwners.name,
        toolOwnerEmail: toolOwners.email,
        toolOwnerName: toolOwners.name,
        resolverEmail: resolvers.email,
      })
      .from(listingClaims)
      .leftJoin(products, eq(listingClaims.productId, products.id))
      .leftJoin(tools, eq(listingClaims.toolId, tools.id))
      .leftJoin(productOwners, eq(products.submitterId, productOwners.id))
      .leftJoin(toolOwners, eq(tools.submitterId, toolOwners.id))
      .leftJoin(
        claimantAccounts,
        eq(listingClaims.reporterUserId, claimantAccounts.id)
      )
      .leftJoin(resolvers, eq(listingClaims.resolvedBy, resolvers.id))
      .where(where)
      .orderBy(
        status === CLAIM_STATUS.PENDING
          ? asc(listingClaims.createdAt)
          : desc(listingClaims.resolvedAt)
      )
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ value: count() }).from(listingClaims).where(where),
  ])

  return {
    rows: rows.map((row) => ({
      id: row.id,
      itemType: row.itemType,
      itemId: (row.productId ?? row.toolId) as string,
      listingName: row.productName ?? row.toolName ?? "(Deleted listing)",
      listingSlug: row.productSlug ?? row.toolSlug ?? null,
      listingStatus: row.productStatus ?? row.toolStatus ?? null,
      ownerEmail: row.productOwnerEmail ?? row.toolOwnerEmail ?? null,
      ownerName: row.productOwnerName ?? row.toolOwnerName ?? null,
      websiteUrl: row.websiteUrl,
      reporterUserId: row.reporterUserId,
      reporterEmail: row.reporterEmail,
      reporterAccountEmail: row.reporterAccountEmail ?? null,
      reporterAccountName: row.reporterAccountName ?? null,
      reporterAccountVerified: Boolean(row.reporterAccountVerified),
      reason: row.reason,
      proofDetails: row.proofDetails,
      status: row.status,
      adminNote: row.adminNote,
      createdAt: row.createdAt,
      resolvedAt: row.resolvedAt,
      resolverEmail: row.resolverEmail,
    })),
    total: total?.value ?? 0,
  }
}

export type AdminClaimRow = Awaited<ReturnType<typeof getAdminClaims>>["rows"][number]

export const resolveAdminClaim = async ({
  id,
  action,
  adminId,
  adminNote,
  transferTarget,
}: {
  id: string
  action: ClaimResolutionAction
  adminId: string
  adminNote?: string | null
  transferTarget?: ClaimTransferTarget
}) => {
  return db.transaction(async (tx) => {
    const [claim] = await tx
      .select()
      .from(listingClaims)
      .where(
        and(
          eq(listingClaims.id, id),
          eq(listingClaims.status, CLAIM_STATUS.PENDING)
        )
      )
      .limit(1)

    if (!claim) {
      throw new ClaimResolutionError("Claim not found or already resolved.", 404)
    }

    const now = new Date()
    const itemId = (claim.itemType === "product" ? claim.productId : claim.toolId) as string
    const table = claim.itemType === "product" ? products : tools

    const [listing] = await tx
      .select({
        id: table.id,
        slug: table.slug,
        name: table.name,
        submitterId: table.submitterId,
      })
      .from(table)
      .where(eq(table.id, itemId))
      .limit(1)

    if (!listing) {
      throw new ClaimResolutionError("Referenced listing no longer exists.", 404)
    }

    const [previousOwner] = listing.submitterId
      ? await tx
          .select({ username: users.username })
          .from(users)
          .where(eq(users.id, listing.submitterId))
          .limit(1)
      : []

    const [linkedBlog] = await tx
      .select({ id: blogs.id, slug: blogs.slug })
      .from(blogs)
      .where(
        claim.itemType === "product"
          ? eq(blogs.productId, itemId)
          : eq(blogs.toolId, itemId)
      )
      .limit(1)

    let transferredToUserId: string | null = null
    let newOwnerUsername: string | null = null

    if (action === CLAIM_RESOLUTION_ACTION.TRANSFER_OWNERSHIP) {
      let claimant:
        | {
            id: string
            email: string
            emailVerified: boolean
            username: string | null
          }
        | undefined

      if (claim.reporterUserId) {
        const [accountUser] = await tx
          .select({
            id: users.id,
            email: users.email,
            emailVerified: users.emailVerified,
            username: users.username,
          })
          .from(users)
          .where(eq(users.id, claim.reporterUserId))
          .limit(1)

        const emailsMatch =
          accountUser &&
          accountUser.email.trim().toLowerCase() ===
            claim.reporterEmail.trim().toLowerCase()

        if (accountUser && !emailsMatch && !transferTarget) {
          throw new ClaimResolutionError(
            `Signed-in account (${accountUser.email}) differs from contact email (${claim.reporterEmail}). Confirm the exact transfer target before transferring.`,
            409
          )
        }

        if (transferTarget === CLAIM_TRANSFER_TARGET.CONTACT_EMAIL) {
          const [contactUser] = await tx
            .select({
              id: users.id,
              email: users.email,
              emailVerified: users.emailVerified,
              username: users.username,
            })
            .from(users)
            .where(
              eq(
                sql`lower(${users.email})`,
                claim.reporterEmail.trim().toLowerCase()
              )
            )
            .limit(1)
          claimant = contactUser
        } else {
          claimant = accountUser
        }
      } else {
        const [contactUser] = await tx
          .select({
            id: users.id,
            email: users.email,
            emailVerified: users.emailVerified,
            username: users.username,
          })
          .from(users)
          .where(
            eq(
              sql`lower(${users.email})`,
              claim.reporterEmail.trim().toLowerCase()
            )
          )
          .limit(1)
        claimant = contactUser
      }

      if (!claimant) {
        throw new ClaimResolutionError(
          `No verified user account exists for ${claim.reporterEmail}. Ask the claimant to sign in with Google first, then transfer ownership.`,
          409
        )
      }

      if (!claimant.emailVerified) {
        throw new ClaimResolutionError(
          `Target account (${claimant.email}) does not have a verified email.`,
          409
        )
      }

      transferredToUserId = claimant.id
      newOwnerUsername = claimant.username ?? null

      await tx
        .update(table)
        .set({ submitterId: claimant.id, updatedAt: now })
        .where(eq(table.id, itemId))

      await tx
        .update(launches)
        .set({ submitterId: claimant.id, updatedAt: now })
        .where(
          claim.itemType === "product"
            ? eq(launches.productId, itemId)
            : eq(launches.toolId, itemId)
        )

      if (linkedBlog) {
        await tx
          .update(blogs)
          .set({ submitterId: claimant.id, updatedAt: now })
          .where(eq(blogs.id, linkedBlog.id))
      }

      if (listing.submitterId && listing.submitterId !== claimant.id) {
        await tx
          .update(ads)
          .set({ status: "paused", updatedAt: now })
          .where(
            and(
              claim.itemType === "product"
                ? eq(ads.productId, itemId)
                : eq(ads.toolId, itemId),
              eq(ads.userId, listing.submitterId),
              inArray(ads.status, ["active", "pending_payment"])
            )
          )
      }

      await tx
        .update(listingRevisions)
        .set({
          status: SUBMISSION_STATUS.REJECTED,
          reviewNote: "Cancelled after listing ownership transfer.",
          reviewedBy: adminId,
          reviewedAt: now,
          updatedAt: now,
        })
        .where(
          and(
            claim.itemType === "product"
              ? eq(listingRevisions.productId, itemId)
              : eq(listingRevisions.toolId, itemId),
            eq(listingRevisions.status, SUBMISSION_STATUS.PENDING)
          )
        )
    } else if (action === CLAIM_RESOLUTION_ACTION.REMOVE_LISTING) {
      await tx
        .update(table)
        .set({
          isDeleted: true,
          deletedAt: now,
          status: "rejected",
          reviewNote:
            adminNote?.trim() ||
            "Removed after verified ownership or duplicate URL claim.",
          reviewedBy: adminId,
          reviewedAt: now,
          updatedAt: now,
        })
        .where(eq(table.id, itemId))

      await tx
        .update(launches)
        .set({
          status: "rejected",
          launchStatus: "cancelled",
          updatedAt: now,
        })
        .where(
          claim.itemType === "product"
            ? eq(launches.productId, itemId)
            : eq(launches.toolId, itemId)
        )

      if (linkedBlog) {
        await tx
          .update(blogs)
          .set({ status: "archived", updatedAt: now })
          .where(eq(blogs.id, linkedBlog.id))
      }

      await tx
        .update(ads)
        .set({ status: "paused", updatedAt: now })
        .where(
          and(
            claim.itemType === "product"
              ? eq(ads.productId, itemId)
              : eq(ads.toolId, itemId),
            inArray(ads.status, ["active", "pending_payment"])
          )
        )

      await tx
        .update(listingRevisions)
        .set({
          status: SUBMISSION_STATUS.REJECTED,
          reviewNote: "Cancelled because the listing was removed.",
          reviewedBy: adminId,
          reviewedAt: now,
          updatedAt: now,
        })
        .where(
          and(
            claim.itemType === "product"
              ? eq(listingRevisions.productId, itemId)
              : eq(listingRevisions.toolId, itemId),
            eq(listingRevisions.status, SUBMISSION_STATUS.PENDING)
          )
        )
    }

    const nextStatus =
      action === CLAIM_RESOLUTION_ACTION.DISMISS
        ? CLAIM_STATUS.DISMISSED
        : CLAIM_STATUS.RESOLVED

    const [updatedClaim] = await tx
      .update(listingClaims)
      .set({
        status: nextStatus,
        adminNote: adminNote?.trim() || null,
        resolvedBy: adminId,
        resolvedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(listingClaims.id, id),
          eq(listingClaims.status, CLAIM_STATUS.PENDING)
        )
      )
      .returning()

    if (!updatedClaim) {
      throw new ClaimResolutionError("Claim was already resolved.", 409)
    }

    return {
      claim: updatedClaim,
      listing,
      action,
      previousOwnerId: listing.submitterId,
      previousOwnerUsername: previousOwner?.username ?? null,
      newOwnerUsername,
      blogSlug: linkedBlog?.slug ?? null,
      transferredToUserId,
    }
  })
}
