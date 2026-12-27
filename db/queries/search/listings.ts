import { and, asc, desc, eq, not } from "drizzle-orm"
import { db } from "@/db"
import { categories, products, tools } from "@/db/schema"
import { ITEM_KIND, type ItemKind } from "@/constants/items"
import type { Pricing, Tier } from "@/constants/plans"
import { SEARCH_RESULTS_LIMIT } from "@/constants/search"
import { hasLaunched, launchedByNow } from "@/lib/catalog/visibility"
import { buildListingMatch } from "@/lib/search/listing-match"

export interface SearchListing {
  id: string
  itemKind: ItemKind
  slug: string
  name: string
  tagline: string
  logoUrl: string | null
  websiteUrl: string
  pricing: Pricing
  tier: Tier
  launchYear: number | null
  launchWeek: number | null
  isUpcoming: boolean
  // Lower is a closer match, see MATCH_RANK.
  matchRank: number
}

interface SearchListingsOptions {
  limit?: number
  upcomingOnly?: boolean
}

// Approved launches booked for a later week are included: their pages and /upcoming are public.
export const searchListings = async (
  itemKind: ItemKind,
  query: string,
  {
    limit = SEARCH_RESULTS_LIMIT,
    upcomingOnly = false,
  }: SearchListingsOptions = {}
): Promise<SearchListing[]> => {
  const isTool = itemKind === ITEM_KIND.TOOL
  const table = isTool ? tools : products
  const match = buildListingMatch(table, query)
  if (!match) return []

  const rows = await db
    .select({
      id: table.id,
      slug: table.slug,
      name: table.name,
      tagline: table.tagline,
      logoUrl: table.logoUrl,
      websiteUrl: table.websiteUrl,
      pricing: table.pricing,
      tier: table.tier,
      launchYear: table.launchYear,
      launchWeek: table.launchWeek,
      matchRank: match.rank,
    })
    .from(table)
    .leftJoin(categories, eq(table.categoryId, categories.id))
    .where(
      and(
        eq(table.status, "approved"),
        eq(table.isDeleted, false),
        upcomingOnly ? not(launchedByNow(table)!) : undefined,
        match.condition
      )
    )
    .orderBy(
      match.rank,
      desc(isTool ? tools.upvotesCount : products.likesCount),
      asc(table.id)
    )
    .limit(limit)

  return rows.map((row) => ({
    ...row,
    itemKind,
    pricing: row.pricing as Pricing,
    tier: row.tier as Tier,
    isUpcoming: !hasLaunched(row),
  }))
}
