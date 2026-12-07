import { db } from "@/db"
import { listingClaims, products, tools } from "@/db/schema"
import { normalizeCanonicalUrl } from "@/utils/urls"
import { and, eq, ne, or, sql } from "drizzle-orm"
import type { ClaimReason } from "@/constants/claims"
import type { LaunchItemType } from "@/constants/launches"

export class ClaimConflictError extends Error {
  readonly status: number

  constructor(message: string, status = 409) {
    super(message)
    this.name = "ClaimConflictError"
    this.status = status
  }
}

export const createListingClaim = async ({
  itemType,
  itemId,
  websiteUrl,
  reporterUserId,
  reporterEmail,
  reason,
  proofDetails,
}: {
  itemType: LaunchItemType
  itemId: string
  websiteUrl: string
  reporterUserId: string | null
  reporterEmail: string
  reason: ClaimReason
  proofDetails: string
}) => {
  const cleanEmail = reporterEmail.trim().toLowerCase()

  const table = itemType === "product" ? products : tools
  const [targetListing] = await db
    .select({
      id: table.id,
      name: table.name,
      slug: table.slug,
      websiteUrl: table.websiteUrl,
      submitterId: table.submitterId,
      status: table.status,
      isDeleted: table.isDeleted,
    })
    .from(table)
    .where(
      and(
        eq(table.id, itemId),
        eq(table.isDeleted, false),
        ne(table.status, "rejected")
      )
    )
    .limit(1)

  if (!targetListing) {
    throw new ClaimConflictError("The referenced listing could not be found.", 404)
  }

  const normalizedWebsiteUrl = normalizeCanonicalUrl(targetListing.websiteUrl)
  const submittedNormalizedUrl = normalizeCanonicalUrl(websiteUrl)
  if (!normalizedWebsiteUrl || submittedNormalizedUrl !== normalizedWebsiteUrl) {
    throw new ClaimConflictError(
      "The submitted URL does not match the referenced listing.",
      400
    )
  }

  if (reporterUserId && targetListing.submitterId === reporterUserId) {
    throw new ClaimConflictError(
      "You already own this listing. You can manage it directly from your dashboard.",
      400
    )
  }

  const duplicateReporterMatcher = reporterUserId
    ? or(
        eq(sql`lower(${listingClaims.reporterEmail})`, cleanEmail),
        eq(listingClaims.reporterUserId, reporterUserId)
      )
    : eq(sql`lower(${listingClaims.reporterEmail})`, cleanEmail)

  const [existingOpen] = await db
    .select({ id: listingClaims.id })
    .from(listingClaims)
    .where(
      and(
        eq(listingClaims.normalizedWebsiteUrl, normalizedWebsiteUrl),
        eq(listingClaims.status, "pending"),
        duplicateReporterMatcher
      )
    )
    .limit(1)

  if (existingOpen) {
    throw new ClaimConflictError(
      "You already have a pending claim or report for this website URL. Our team will review it shortly.",
      409
    )
  }

  const [claim] = await db
    .insert(listingClaims)
    .values({
      itemType,
      productId: itemType === "product" ? itemId : null,
      toolId: itemType === "tool" ? itemId : null,
      websiteUrl: targetListing.websiteUrl,
      normalizedWebsiteUrl,
      reporterUserId,
      reporterEmail: cleanEmail,
      reason,
      proofDetails: proofDetails.trim(),
      status: "pending",
    })
    .returning()

  return {
    claim,
    listingName: targetListing.name,
  }
}
