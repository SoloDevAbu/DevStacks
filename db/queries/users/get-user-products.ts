import { db } from "@/db"
import { products, categories, externalLinkVisits } from "@/db/schema"
import { and, eq, desc, inArray } from "drizzle-orm"
import type { DbProduct } from "@/types/entities"
import { hasLaunched } from "@/lib/catalog/visibility"
import { formatLaunchStart } from "@/utils/iso-weeks"
import { getLatestRevisionSummaries, type ListingRevisionSummary } from "@/db/queries/revisions"
import { isAwaitingPayment } from "@/db/queries/launches/awaiting-payment"
import { findSoonerOffers } from "@/db/queries/launches/sooner-offers"
import type { SubmitWeek } from "@/constants/routes"

export interface UserDashboardProduct extends DbProduct, ListingRevisionSummary {
  reviewNote: string | null
  launchYear: number | null
  launchWeek: number | null
  // Set while an approved or pending listing is booked into a week that hasn't started.
  goesLiveAt: string | null
  // Created by "Pay & launch" and not paid for yet, so it has no launch date.
  awaitingPayment: boolean
  // An earlier week this free listing could launch in by paying. Null when there is no offer.
  soonerWeek: SubmitWeek | null
  externalVisitsCount: number
}

export const getUserProducts = async (
  userId: string
): Promise<UserDashboardProduct[]> => {
  const userProducts = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      tagline: products.tagline,
      description: products.description,
      problemStatement: products.problemStatement,
      solution: products.solution,
      uniqueValue: products.uniqueValue,
      tags: products.tags,
      platforms: products.platforms,
      likesCount: products.likesCount,
      commentsCount: products.commentsCount,
      viewsCount: products.viewsCount,
      pricing: products.pricing,
      tier: products.tier,
      badgeVerified: products.badgeVerified,
      badgeCheckFailures: products.badgeCheckFailures,
      status: products.status,
      reviewNote: products.reviewNote,
      launchYear: products.launchYear,
      launchWeek: products.launchWeek,
      awaitingPayment: isAwaitingPayment("product"),
      logoUrl: products.logoUrl,
      websiteUrl: products.websiteUrl,
      githubUrl: products.githubUrl,
      twitterUrl: products.twitterUrl,
      linkedinUrl: products.linkedinUrl,
      discordUrl: products.discordUrl,
      appStoreUrl: products.appStoreUrl,
      playStoreUrl: products.playStoreUrl,
      chromeExtensionUrl: products.chromeExtensionUrl,
      images: products.images,
      demoVideoUrl: products.demoVideoUrl,
      useCases: products.useCases,
      categoryId: products.categoryId,
      category: categories.name,
      categorySlug: categories.slug,
      submitterId: products.submitterId,
      createdAt: products.createdAt,
      updatedAt: products.updatedAt,
    })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.submitterId, userId), eq(products.isDeleted, false)))
    .orderBy(desc(products.createdAt))

  const productIds = userProducts.map((p) => p.id)

  const [revisions, soonerOffers] = await Promise.all([
    getLatestRevisionSummaries("product", productIds),
    findSoonerOffers(userProducts),
  ])

  const visits =
    productIds.length > 0
      ? await db
          .select({
            productId: externalLinkVisits.productId,
          })
          .from(externalLinkVisits)
          .where(inArray(externalLinkVisits.productId, productIds))
      : []

  const visitCounts = new Map<string, number>()
  for (const v of visits) {
    if (v.productId) {
      visitCounts.set(v.productId, (visitCounts.get(v.productId) || 0) + 1)
    }
  }

  return userProducts.map((p) => ({
    ...(p as unknown as DbProduct),
    reviewNote: p.reviewNote,
    launchYear: p.launchYear,
    launchWeek: p.launchWeek,
    awaitingPayment: p.awaitingPayment,
    goesLiveAt:
      !p.awaitingPayment && p.launchYear && p.launchWeek && !hasLaunched(p)
        ? formatLaunchStart(p.launchYear, p.launchWeek)
        : null,
    soonerWeek: soonerOffers.get(p.id) ?? null,
    externalVisitsCount: visitCounts.get(p.id) || 0,
    hasPendingEdit: revisions.get(p.id)?.hasPendingEdit ?? false,
    rejectedEditNote: revisions.get(p.id)?.rejectedEditNote ?? null,
  }))
}
