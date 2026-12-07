import { INDEX_THRESHOLDS } from "@/constants/indexing"
import { getCuratedAlternatives } from "@/constants/alternatives"

export const isCategoryIndexable = (itemCount: number): boolean =>
  itemCount >= INDEX_THRESHOLDS.CATEGORY_MIN_ITEMS

// Every maker with at least one live launch earns indexing so their launches and stack graph
// are crawlable; 0-launch and future-scheduled-only profiles remain noindex.
export const isMakerIndexable = ({
  listingsCount,
}: {
  listingsCount: number
  bio?: string | null
}): boolean => listingsCount >= INDEX_THRESHOLDS.MAKER_MIN_LISTINGS

export const isBuiltWithIndexable = (productCount: number): boolean =>
  productCount >= INDEX_THRESHOLDS.BUILT_WITH_MIN_PRODUCTS

// Catalog siblings share one broad category, so only a hand-checked list makes the page useful.
export const isAlternativesIndexable = (toolSlug: string): boolean =>
  Boolean(getCuratedAlternatives(toolSlug))

export const indexingRobots = (isIndexable: boolean) => ({
  index: isIndexable,
  follow: true,
})

// Search, category, pricing and sort views duplicate a hub page; only plain pagination stays indexable.
export const isListViewIndexable = ({
  q,
  category,
  pricing,
  sortBy,
}: {
  q?: string
  category?: string
  pricing?: string
  sortBy?: string
}): boolean =>
  !q?.trim() &&
  !category?.trim() &&
  (!pricing || pricing.toLowerCase() === "all") &&
  !sortBy
