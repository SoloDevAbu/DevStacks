import { db } from "@/db"
import { tools, categories, users } from "@/db/schema"
import { and, desc, eq, ilike, inArray, ne, or, sql } from "drizzle-orm"
import type { DbTool } from "@/types/entities"
import { launchedByNow } from "@/lib/catalog/visibility"
import { rotateAfter } from "@/db/queries/rotation"
import { getSlugLookupForms } from "@/utils/slug"

export const getToolBySlugOrName = async (slugOrName: string) => {
  const [row] = await db
    .select({
      id: tools.id,
      slug: tools.slug,
      name: tools.name,
    })
    .from(tools)
    .where(
      and(
        or(eq(tools.slug, slugOrName), ilike(tools.name, slugOrName)),
        eq(tools.isDeleted, false)
      )
    )
    .limit(1)

  return row ?? null
}

export const getToolLaunchTargetBySlug = async (slug: string) => {
  const [tool] = await db
    .select({
      id: tools.id,
      status: tools.status,
      isDeleted: tools.isDeleted,
      launchYear: tools.launchYear,
      launchWeek: tools.launchWeek,
      submitterId: tools.submitterId,
      createdAt: tools.createdAt,
    })
    .from(tools)
    .where(
      and(
        inArray(tools.slug, getSlugLookupForms(slug)),
        eq(tools.isDeleted, false)
      )
    )
    .limit(1)

  return tool ?? null
}

export const getToolBySlug = async (slug: string) => {
  const [row] = await db
    .select({
      id: tools.id,
      slug: tools.slug,
      name: tools.name,
      tagline: tools.tagline,
      description: tools.description,
      problemStatement: tools.problemStatement,
      solution: tools.solution,
      uniqueValue: tools.uniqueValue,
      websiteUrl: tools.websiteUrl,
      logoUrl: tools.logoUrl,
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
      keywords: tools.keywords,
      targetAudience: tools.targetAudience,
      metaTitle: tools.metaTitle,
      metaDescription: tools.metaDescription,
      aiContext: tools.aiContext,
      geoTarget: tools.geoTarget,
      asoCategory: tools.asoCategory,
      tags: tools.tags,
      platforms: tools.platforms,
      pricing: tools.pricing,
      tier: tools.tier,
      badgeVerified: tools.badgeVerified,
      status: tools.status,
      launchYear: tools.launchYear,
      launchWeek: tools.launchWeek,
      upvotesCount: tools.upvotesCount,
      buildsCount: tools.buildsCount,
      commentsCount: tools.commentsCount,
      viewsCount: tools.viewsCount,
      categoryId: tools.categoryId,
      category: categories.name,
      categorySlug: categories.slug,
      submitterId: tools.submitterId,
      submitterName: users.name,
      submitterUsername: users.username,
      submitterCountry: users.country,
      submitterState: users.state,
      submitterAvatarUrl: sql<
        string | null
      >`COALESCE(${users.image}, ${users.avatarUrl})`,
      isDeleted: tools.isDeleted,
      deletedAt: tools.deletedAt,
      createdAt: tools.createdAt,
      updatedAt: tools.updatedAt,
    })
    .from(tools)
    .leftJoin(categories, eq(tools.categoryId, categories.id))
    .leftJoin(users, eq(tools.submitterId, users.id))
    .where(
      and(
        inArray(tools.slug, getSlugLookupForms(slug)),
        eq(tools.isDeleted, false)
      )
    )
    .limit(1)

  return row ?? null
}

export const getRelatedTools = async (
  categoryId: string | null | undefined,
  currentToolId: string,
  limit = 4,
  { byVotes = false }: { byVotes?: boolean } = {}
): Promise<DbTool[]> => {
  if (!categoryId) return []
  try {
    const rows = await db
      .select({
        id: tools.id,
        slug: tools.slug,
        name: tools.name,
        tagline: tools.tagline,
        description: tools.description,
        websiteUrl: tools.websiteUrl,
        logoUrl: tools.logoUrl,
        pricing: tools.pricing,
        tier: tools.tier,
        badgeVerified: tools.badgeVerified,
        upvotesCount: tools.upvotesCount,
        buildsCount: tools.buildsCount,
        categoryId: tools.categoryId,
        category: categories.name,
        categorySlug: categories.slug,
        createdAt: tools.createdAt,
        tags: tools.tags,
        platforms: tools.platforms,
      })
      .from(tools)
      .leftJoin(categories, eq(tools.categoryId, categories.id))
      .where(
        and(
          eq(tools.status, "approved"),
          launchedByNow(tools),
          eq(tools.isDeleted, false),
          eq(tools.categoryId, categoryId),
          ne(tools.id, currentToolId)
        )
      )
      .orderBy(
        ...(byVotes
          ? [desc(tools.upvotesCount)]
          : rotateAfter(tools.id, currentToolId))
      )
      .limit(limit)

    return rows as unknown as DbTool[]
  } catch {
    return []
  }
}
