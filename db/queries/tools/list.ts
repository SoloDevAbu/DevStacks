import { db } from "@/db"
import { tools, categories, users } from "@/db/schema"
import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm"
import { unstable_cache } from "next/cache"
import { CACHE_TAGS, CACHE_REVALIDATE_SECONDS } from "@/constants/cache"
import type { DbTool } from "@/types/entities"
import type { Tier } from "@/constants/plans"
import { launchedByNow } from "@/lib/catalog/visibility"
import { buildPaidPlacement, isDefaultSort } from "@/lib/rankings/placement"
import { buildListingMatch } from "@/lib/search/listing-match"

export type ToolListFilters = {
  q?: string
  category?: string
  tag?: string
  platform?: string
  pricing?: string
  tier?: string
  page?: number
  limit?: number
  sortBy?: "upvotes" | "builds" | "recent" | "views"
  promotedFirst?: boolean
}

const PRICING_VALUES = ["Free", "Freemium", "Paid", "Open Source"] as const

const buildToolFilter = ({
  q,
  category,
  tag,
  platform,
  pricing,
  tier,
}: ToolListFilters) => {
  const conditions = [
    eq(tools.status, "approved"),
    launchedByNow(tools),
    eq(tools.isDeleted, false),
  ]

  const match = q ? buildListingMatch(tools, q) : null
  if (match) conditions.push(match.condition)

  if (category && category.trim() && category.toLowerCase() !== "all") {
    const trimmedCat = category.trim()
    conditions.push(
      or(
        eq(categories.slug, trimmedCat.toLowerCase()),
        ilike(categories.name, trimmedCat),
        sql`${tools.categoryId}::text = ${trimmedCat}`
      )!
    )
  }

  if (tag && tag.trim()) {
    conditions.push(sql`${tools.tags} @> ARRAY[${tag.trim()}]::text[]`)
  }

  if (platform && platform.trim()) {
    conditions.push(
      sql`${tools.platforms} @> ARRAY[${platform.trim()}]::platform[]`
    )
  }

  if (pricing && pricing.trim() && pricing.toLowerCase() !== "all") {
    const matchedPricing = PRICING_VALUES.find(
      (p) => p.toLowerCase() === pricing.trim().toLowerCase()
    )
    if (matchedPricing) {
      conditions.push(eq(tools.pricing, matchedPricing))
    }
  }

  if (tier && tier.trim() && tier.toLowerCase() !== "all") {
    conditions.push(eq(tools.tier, tier.trim() as Tier))
  }

  return { where: and(...conditions), match }
}

export const getTools = async (
  filters: ToolListFilters = {}
): Promise<DbTool[]> => {
  const {
    page = 1,
    limit = 20,
    sortBy = "upvotes",
    promotedFirst = false,
  } = filters
  const { where, match } = buildToolFilter(filters)
  const safePage = Math.max(1, page)
  const safeLimit = Math.min(5000, Math.max(1, limit))
  const offset = (safePage - 1) * safeLimit

  const orderMap = {
    upvotes: desc(tools.upvotesCount),
    builds: desc(tools.buildsCount),
    recent: desc(tools.createdAt),
    views: desc(tools.viewsCount),
  }

  // The id settles ties, so equal counts can't repeat or skip a listing between pages.
  const organicOrder = [
    orderMap[sortBy] ?? desc(tools.upvotesCount),
    asc(tools.id),
  ]
  const placement = promotedFirst
    ? buildPaidPlacement(tools, organicOrder)
    : undefined

  const rows = await db
    .select({
      id: tools.id,
      slug: tools.slug,
      name: tools.name,
      tagline: tools.tagline,
      tags: tools.tags,
      platforms: tools.platforms,
      upvotesCount: tools.upvotesCount,
      buildsCount: tools.buildsCount,
      commentsCount: tools.commentsCount,
      viewsCount: tools.viewsCount,
      pricing: tools.pricing,
      tier: tools.tier,
      logoUrl: tools.logoUrl,
      websiteUrl: tools.websiteUrl,
      categoryId: tools.categoryId,
      category: categories.name,
      categorySlug: categories.slug,
      submitterId: tools.submitterId,
      submitterName: users.name,
      submitterUsername: users.username,
      submitterCountry: users.country,
      submitterAvatarUrl: users.avatarUrl,
      createdAt: tools.createdAt,
      updatedAt: tools.updatedAt,
      ...placement?.columns,
    })
    .from(tools)
    .leftJoin(categories, eq(tools.categoryId, categories.id))
    .leftJoin(users, eq(tools.submitterId, users.id))
    .where(where)
    .orderBy(
      ...(placement ? [placement.order] : []),
      ...(match && isDefaultSort(sortBy) ? [match.rank] : []),
      ...organicOrder
    )
    .limit(safeLimit)
    .offset(offset)

  return rows as unknown as DbTool[]
}

export const countTools = async (filters: ToolListFilters): Promise<number> => {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(tools)
    .leftJoin(categories, eq(tools.categoryId, categories.id))
    .where(buildToolFilter(filters).where)

  return Number(row?.count ?? 0)
}

export const getToolSlugsForStatic = async (
  limit: number = 1000,
  { includeScheduled = false }: { includeScheduled?: boolean } = {}
) => {
  const safeLimit = Math.min(5000, Math.max(1, limit))
  const conditions = [eq(tools.status, "approved"), eq(tools.isDeleted, false)]
  if (!includeScheduled) conditions.push(launchedByNow(tools)!)

  return db
    .select({
      slug: tools.slug,
      name: tools.name,
      logoUrl: tools.logoUrl,
      updatedAt: tools.updatedAt,
    })
    .from(tools)
    .where(and(...conditions))
    .orderBy(desc(tools.upvotesCount))
    .limit(safeLimit)
}

export const getToolsStats = async () => {
  const [row] = await db
    .select({
      totalCount: sql<number>`count(*)::int`,
      totalBuilds: sql<number>`coalesce(sum(${tools.buildsCount}), 0)::int`,
    })
    .from(tools)
    .where(
      and(
        eq(tools.status, "approved"),
        launchedByNow(tools),
        eq(tools.isDeleted, false)
      )
    )

  return {
    totalCount: Number(row?.totalCount ?? 0),
    totalBuilds: Number(row?.totalBuilds ?? 0),
  }
}

export const getCachedTools = unstable_cache(
  async (filters: ToolListFilters) => getTools(filters),
  [CACHE_TAGS.TOOLS_LIST],
  { revalidate: CACHE_REVALIDATE_SECONDS.RANKINGS, tags: [CACHE_TAGS.TOOLS_LIST] }
)

export const getCachedToolsStats = unstable_cache(
  async () => getToolsStats(),
  [CACHE_TAGS.TOOLS_STATS],
  { revalidate: CACHE_REVALIDATE_SECONDS.LISTS, tags: [CACHE_TAGS.TOOLS_STATS] }
)
