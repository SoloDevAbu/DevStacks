import { revalidatePath, revalidateTag } from "next/cache"
import { CATALOG_CACHE_TAGS } from "@/constants/cache"
import { CACHE_TAGS } from "@/constants/cache"
import { ROUTES } from "@/constants/routes"
import { decodePath, encodePath } from "@/utils/urls"

export const TOOL_CATEGORY_PATTERN = "/tools/category/[slug]"
export const PRODUCT_CATEGORY_PATTERN = "/products/category/[slug]"

interface CatalogChange {
  productSlug?: string
  toolSlug?: string
  makerUsername?: string
  blogSlug?: string
}

// Next tags a page built during the deploy, and every route handler, with the percent-encoded path,
// but tags a page rendered later with the decoded one. Both are expired, or a listing with a
// non-ASCII slug stays stale. Every path built from a slug is refreshed through here.
export const revalidateEntityPath = (path: string) =>
  new Set([encodePath(path), decodePath(path)]).forEach((form) =>
    revalidatePath(form)
  )

// Hub pages that read the database directly instead of through a tagged cache. They are few and
// fixed, so a catalog change or the weekly rollover expires them by path.
const HUB_PATHS = [
  ROUTES.UPCOMING,
  ROUTES.UPCOMING_MARKDOWN,
  "/v1/upcoming",
  ROUTES.BLOG,
  ROUTES.MAKERS,
  ROUTES.TRENDING,
  ROUTES.PRICING,
  ROUTES.CATEGORIES,
  ROUTES.PRODUCT_CATEGORIES,
  ROUTES.TOOL_CATEGORIES,
  ROUTES.DISCOVER_POPULAR_BUILDING_BLOCKS,
  ROUTES.SITEMAP,
] as const

export const revalidateHubs = () =>
  HUB_PATHS.forEach((path) => revalidatePath(path))

// Only the listing caches, the hub pages and the changed entity's own pages are marked stale.
// Expiring the whole route tree on every mutation would force a re-render (one database hit and
// one R2 write) of every page on its next visit.
export const revalidateUpcoming = () => {
  revalidateTag(CACHE_TAGS.WEEKLY_LAUNCHES, "max")
  revalidatePath(ROUTES.UPCOMING)
  revalidatePath(ROUTES.UPCOMING_MARKDOWN)
  revalidatePath("/v1/upcoming")
  revalidatePath(ROUTES.LLMS_TXT)
  revalidatePath(ROUTES.LLMS_FULL_TXT)
  revalidatePath(ROUTES.UNEED_ALTERNATIVE)
  revalidatePath(ROUTES.DIRECTORY("uneed"))
  revalidatePath("/api/md/compare/uneed")
  revalidatePath("/api/md/directories/uneed")
}

export const revalidateCatalog = ({
  productSlug,
  toolSlug,
  makerUsername,
  blogSlug,
}: CatalogChange = {}) => {
  CATALOG_CACHE_TAGS.forEach((tag) => revalidateTag(tag, "max"))
  revalidateHubs()

  const entityPaths = [
    productSlug && ROUTES.PRODUCT(productSlug),
    toolSlug && ROUTES.TOOL(toolSlug),
    toolSlug && ROUTES.BUILT_WITH(toolSlug),
    toolSlug && ROUTES.ALTERNATIVES(toolSlug),
    makerUsername && ROUTES.MAKER(makerUsername),
    blogSlug && ROUTES.BLOG_POST(blogSlug),
  ].filter((path): path is string => Boolean(path))

  entityPaths.forEach(revalidateEntityPath)

  // Category pages read the database directly and the caller does not know the listing's category.
  if (toolSlug) revalidatePath(TOOL_CATEGORY_PATTERN, "page")
  if (productSlug) revalidatePath(PRODUCT_CATEGORY_PATTERN, "page")
}

// A profile edit only changes the maker's own page and the makers hub; expiring the catalog here
// would re-render every list page on each profile save.
export const revalidateMaker = (makerUsername?: string) => {
  revalidatePath(ROUTES.MAKERS)
  if (makerUsername) revalidateEntityPath(ROUTES.MAKER(makerUsername))
}

interface VoteChange {
  productSlug?: string
  toolSlug?: string
}

// Only the voted item's own page is refreshed. Ranked lists pick up vote counts on the
// CACHE_REVALIDATE_SECONDS.RANKINGS timer, so a burst of votes no longer re-runs the ranking
// queries once per vote. A cache failure is logged rather than thrown because the vote is already
// committed by the time this runs.
export const revalidateVote = ({ productSlug, toolSlug }: VoteChange) => {
  try {
    if (productSlug) revalidateEntityPath(ROUTES.PRODUCT(productSlug))
    if (toolSlug) revalidateEntityPath(ROUTES.TOOL(toolSlug))
  } catch (error) {
    console.error("[Cache] Vote revalidation failed:", error)
  }
}
