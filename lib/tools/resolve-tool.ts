import { cache } from "react"
import { db } from "@/db"
import { products, productTools, tools, categories } from "@/db/schema"
import { and, countDistinct, eq, ilike, or, sql } from "drizzle-orm"
import { getToolBySlug } from "@/db/queries/tools/get"
import {
  hasLaunched,
  isApprovedListing,
  isPubliclyVisible,
  launchedByNow,
} from "@/lib/catalog/visibility"

import type { DbTool, DbProduct } from "@/types/entities"

export interface FullTool extends DbTool {
  description: string
  problemStatement?: string | null
  solution?: string | null
  uniqueValue?: string | null
  githubUrl?: string | null
  twitterUrl?: string | null
  linkedinUrl?: string | null
  discordUrl?: string | null
  appStoreUrl?: string | null
  playStoreUrl?: string | null
  chromeExtensionUrl?: string | null
  keywords?: string | null
  targetAudience?: string | null
  metaTitle?: string | null
  metaDescription?: string | null
  aiContext?: string | null
  geoTarget?: string | null
  asoCategory?: string | null
  platforms: string[]
  launchYear?: number | null
  launchWeek?: number | null
  submitterState?: string | null
  createdAt?: Date
  updatedAt?: Date
}

const mapFullTool = (
  dbTool: NonNullable<Awaited<ReturnType<typeof getToolBySlug>>>
): FullTool =>
  ({
    ...dbTool,
    pricing: dbTool.pricing as FullTool["pricing"],
    tier: dbTool.tier as FullTool["tier"],
    platforms: dbTool.platforms ?? [],
    tags: dbTool.tags ?? [],
  }) as FullTool

const loadToolWithGuard = async (
  slug: string,
  allow: (tool: NonNullable<Awaited<ReturnType<typeof getToolBySlug>>>) => boolean
): Promise<FullTool | null> => {
  try {
    const dbTool = await getToolBySlug(slug)
    if (dbTool && allow(dbTool)) {
      return mapFullTool(dbTool)
    }
  } catch {
    return null
  }
  return null
}

export const resolveTool = cache(
  async (slug: string): Promise<FullTool | null> =>
    loadToolWithGuard(slug, isApprovedListing)
)

export const resolveLaunchedTool = cache(
  async (slug: string): Promise<FullTool | null> =>
    loadToolWithGuard(slug, isPubliclyVisible)
)

export const resolveUpcomingTool = cache(
  async (slug: string): Promise<FullTool | null> =>
    loadToolWithGuard(
      slug,
      (tool) => isApprovedListing(tool) && !hasLaunched(tool)
    )
)

const builtWithProductConditions = () => [
  eq(products.status, "approved"),
  launchedByNow(products),
  eq(products.isDeleted, false),
]

const uniqueById = <T extends { id: string }>(rows: readonly T[]): T[] => [
  ...new Map(rows.map((row) => [row.id, row])).values(),
]

// Same match as getProductsBuiltWithTool (linked tool, or a free-text stack entry with the tool's
// name), so the sitemap and the page agree on which showcases are indexable.
export const getBuiltWithCountsBySlug = async (): Promise<
  Map<string, number>
> => {
  try {
    const rows = await db
      .select({ slug: tools.slug, count: countDistinct(products.id) })
      .from(tools)
      .innerJoin(
        productTools,
        or(
          eq(productTools.toolId, tools.id),
          sql`${productTools.name} ilike ${tools.name}`
        )
      )
      .innerJoin(products, eq(products.id, productTools.productId))
      .where(and(...builtWithProductConditions()))
      .groupBy(tools.slug)

    return new Map(rows.map(({ slug, count }) => [slug, Number(count)]))
  } catch {
    return new Map()
  }
}

export const getProductsBuiltWithTool = async (
  toolSlug: string,
  toolName?: string,
  limit = 10
): Promise<DbProduct[]> => {
  try {
    const conditions = builtWithProductConditions()

    if (toolName && toolName.trim()) {
      conditions.push(
        or(eq(tools.slug, toolSlug), ilike(productTools.name, toolName.trim()))!
      )
    } else {
      conditions.push(eq(tools.slug, toolSlug))
    }

    const rows = await db
      .select({
        id: products.id,
        slug: products.slug,
        name: products.name,
        tagline: products.tagline,
        tags: products.tags,
        platforms: products.platforms,
        likesCount: products.likesCount,
        commentsCount: products.commentsCount,
        viewsCount: products.viewsCount,
        pricing: products.pricing,
        tier: products.tier,
        logoUrl: products.logoUrl,
        websiteUrl: products.websiteUrl,
        categoryId: products.categoryId,
        category: categories.name,
        categorySlug: categories.slug,
        createdAt: products.createdAt,
        updatedAt: products.updatedAt,
      })
      .from(products)
      .innerJoin(productTools, eq(products.id, productTools.productId))
      .leftJoin(tools, eq(productTools.toolId, tools.id))
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(and(...conditions))
      .limit(limit)

    return uniqueById(rows) as unknown as DbProduct[]
  } catch {
    return []
  }
}
