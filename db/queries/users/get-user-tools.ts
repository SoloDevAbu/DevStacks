import { db } from "@/db"
import { tools, categories, externalLinkVisits } from "@/db/schema"
import { and, eq, desc, inArray } from "drizzle-orm"
import type { DbTool } from "@/types/entities"
import { hasLaunched } from "@/lib/catalog/visibility"
import { formatLaunchStart } from "@/utils/iso-weeks"
import { getLatestRevisionSummaries, type ListingRevisionSummary } from "@/db/queries/revisions"
import { isAwaitingPayment } from "@/db/queries/launches/awaiting-payment"
import { findSoonerOffers } from "@/db/queries/launches/sooner-offers"
import type { SubmitWeek } from "@/constants/routes"

export interface UserDashboardTool extends DbTool, ListingRevisionSummary {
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

export const getUserTools = async (
  userId: string
): Promise<UserDashboardTool[]> => {
  const userTools = await db
    .select({
      id: tools.id,
      slug: tools.slug,
      name: tools.name,
      tagline: tools.tagline,
      description: tools.description,
      problemStatement: tools.problemStatement,
      solution: tools.solution,
      uniqueValue: tools.uniqueValue,
      tags: tools.tags,
      platforms: tools.platforms,
      upvotesCount: tools.upvotesCount,
      buildsCount: tools.buildsCount,
      commentsCount: tools.commentsCount,
      viewsCount: tools.viewsCount,
      pricing: tools.pricing,
      tier: tools.tier,
      badgeVerified: tools.badgeVerified,
      badgeCheckFailures: tools.badgeCheckFailures,
      status: tools.status,
      reviewNote: tools.reviewNote,
      launchYear: tools.launchYear,
      launchWeek: tools.launchWeek,
      awaitingPayment: isAwaitingPayment("tool"),
      logoUrl: tools.logoUrl,
      websiteUrl: tools.websiteUrl,
      githubUrl: tools.githubUrl,
      twitterUrl: tools.twitterUrl,
      linkedinUrl: tools.linkedinUrl,
      discordUrl: tools.discordUrl,
      appStoreUrl: tools.appStoreUrl,
      playStoreUrl: tools.playStoreUrl,
      chromeExtensionUrl: tools.chromeExtensionUrl,
      images: tools.images,
      demoVideoUrl: tools.demoVideoUrl,
      useCases: tools.useCases,
      categoryId: tools.categoryId,
      category: categories.name,
      categorySlug: categories.slug,
      submitterId: tools.submitterId,
      createdAt: tools.createdAt,
      updatedAt: tools.updatedAt,
    })
    .from(tools)
    .leftJoin(categories, eq(tools.categoryId, categories.id))
    .where(and(eq(tools.submitterId, userId), eq(tools.isDeleted, false)))
    .orderBy(desc(tools.createdAt))

  const toolIds = userTools.map((t) => t.id)

  const [revisions, soonerOffers] = await Promise.all([
    getLatestRevisionSummaries("tool", toolIds),
    findSoonerOffers(userTools),
  ])

  const visits =
    toolIds.length > 0
      ? await db
          .select({
            toolId: externalLinkVisits.toolId,
          })
          .from(externalLinkVisits)
          .where(inArray(externalLinkVisits.toolId, toolIds))
      : []

  const visitCounts = new Map<string, number>()
  for (const v of visits) {
    if (v.toolId) {
      visitCounts.set(v.toolId, (visitCounts.get(v.toolId) || 0) + 1)
    }
  }

  return userTools.map((t) => ({
    ...(t as unknown as DbTool),
    reviewNote: t.reviewNote,
    launchYear: t.launchYear,
    launchWeek: t.launchWeek,
    awaitingPayment: t.awaitingPayment,
    goesLiveAt:
      !t.awaitingPayment && t.launchYear && t.launchWeek && !hasLaunched(t)
        ? formatLaunchStart(t.launchYear, t.launchWeek)
        : null,
    soonerWeek: soonerOffers.get(t.id) ?? null,
    externalVisitsCount: visitCounts.get(t.id) || 0,
    hasPendingEdit: revisions.get(t.id)?.hasPendingEdit ?? false,
    rejectedEditNote: revisions.get(t.id)?.rejectedEditNote ?? null,
  }))
}
