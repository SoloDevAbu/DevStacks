import type { Metadata } from "next"
import { ToolsHero } from "@/components/tools/tools-hero"
import {
  collectionPageSchema,
  breadcrumbSchema,
  buildEntityGraph,
  safeJsonLd,
} from "@/lib/seo/schema"
import { ITEM_KIND } from "@/constants/items"
import { SITE_CONFIG } from "@/constants/site"
import { searchListings } from "@/db/queries/search/listings"
import { PROMOTED_FIRST_RANKED_BY } from "@/constants/rankings"
import { ROUTES } from "@/constants/routes"
import { AI_PROMPTS } from "@/lib/prompts"
import {
  countTools,
  getTools,
  getCachedTools,
  getCachedToolsStats,
} from "@/db/queries/tools/list"
import { getCachedToolCategories } from "@/db/queries/categories/list"
import type { DbTool } from "@/types/entities"
import { ToolsDirectoryContent } from "./tools-content"
import type { SortOption } from "@/components/tools/tools-filter-bar"
import { resolveCategoryHubPath } from "@/lib/catalog/category-url"
import { usesPaidPlacement } from "@/lib/rankings/placement"
import { indexingRobots, isListViewIndexable } from "@/utils/indexing"
import { getCategoryPath, toAbsoluteUrl } from "@/utils/urls"
import { notFound, permanentRedirect } from "next/navigation"

export type ToolsSearchParams = {
  category?: string
  q?: string
  pricing?: string
  sortBy?: SortOption
  page?: string
}

export const getToolsMetadata = async (
  searchParams: ToolsSearchParams
): Promise<Metadata> => {
  const category = searchParams?.category
  const q = searchParams?.q
  const pricing = searchParams?.pricing
  const sortBy = searchParams?.sortBy
  const pageStr = searchParams?.page
  const parsedPage = pageStr ? parseInt(pageStr, 10) : 1
  const currentPage =
    Number.isInteger(parsedPage) && parsedPage > 1 ? parsedPage : 1

  const filterSuffix = [
    category ? `Category: ${category}` : null,
    pricing && pricing.toLowerCase() !== "all" ? `Pricing: ${pricing}` : null,
    sortBy ? `Sorted by: ${sortBy}` : null,
    currentPage > 1 ? `Page ${currentPage}` : null,
  ]
    .filter(Boolean)
    .join(" • ")

  const baseTitle = category
    ? `${category} Developer Tools, APIs & Infrastructure${currentPage > 1 ? ` (Page ${currentPage})` : ""}`
    : q
      ? `Search "${q}" Developer Tools`
      : filterSuffix.length > 0
        ? `Developer Tools (${filterSuffix})`
        : `Developer Tools Directory: APIs, Infra & SDKs`

  const title = baseTitle

  const description = category
    ? `Browse verified developer tools, infrastructure, and APIs in the ${category} category on ${SITE_CONFIG.name}. Explore upvotes and products built with them.`
    : `Browse developer tools, APIs, SDKs and infrastructure on ${SITE_CONFIG.name}. ${PROMOTED_FIRST_RANKED_BY} community upvotes. See what each one powers.`

  const cleanCategory = category?.trim()

  let canonicalUrl = `${SITE_CONFIG.url}/tools`
  if (cleanCategory) {
    canonicalUrl = toAbsoluteUrl(
      await resolveCategoryHubPath("tool", cleanCategory)
    )
  } else if (currentPage > 1) {
    canonicalUrl = `${SITE_CONFIG.url}/tools?page=${currentPage}`
  }

  const ogImageUrl = SITE_CONFIG.ogImageUrl

  return {
    title,
    description,
    keywords: category
      ? [
          category,
          `${category} devtools`,
          `${category} APIs`,
          ...SITE_CONFIG.keywords,
        ]
      : [...SITE_CONFIG.keywords],
    alternates: {
      canonical: canonicalUrl,
    },
    robots: isListViewIndexable({ q, category, pricing, sortBy })
      ? undefined
      : indexingRobots(false),
    openGraph: {
      title: `${baseTitle} | ${SITE_CONFIG.name}`,
      description,
      url: canonicalUrl,
      siteName: SITE_CONFIG.name,
      type: "website",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${baseTitle} | ${SITE_CONFIG.name}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${baseTitle} | ${SITE_CONFIG.name}`,
      description,
      images: [ogImageUrl],
    },
  }
}

export const ToolsDirectory = async ({
  searchParams,
}: {
  searchParams: ToolsSearchParams
}) => {
  const category = searchParams?.category
  const q = searchParams?.q
  const pricing = searchParams?.pricing
  const sortBy = searchParams?.sortBy ?? "upvotes"
  const pageStr = searchParams?.page
  const parsedPage = pageStr ? parseInt(pageStr, 10) : 1
  const currentPage =
    Number.isInteger(parsedPage) && parsedPage > 1 ? parsedPage : 1
  const pageSize = 20

  const breadcrumbItems = [
    { name: "Home", url: SITE_CONFIG.url },
    { name: "Tools", url: `${SITE_CONFIG.url}/tools` },
  ]
  if (category) {
    breadcrumbItems.push({
      name: `${category} Tools`,
      url: toAbsoluteUrl(await resolveCategoryHubPath("tool", category)),
    })
  }
  const breadcrumbs = breadcrumbSchema(breadcrumbItems)

  const hasTextQuery = Boolean(q && q.trim())

  const filters = {
    category,
    q,
    pricing: pricing && pricing.toLowerCase() !== "all" ? pricing : undefined,
  }
  const showsUpcoming = hasTextQuery && !category && currentPage === 1

  const [initialTools, stats, categories, searchCount, upcomingMatches] =
    await Promise.all([
      (hasTextQuery ? getTools : getCachedTools)({
        ...filters,
        sortBy,
        limit: pageSize,
        page: currentPage,
        promotedFirst: usesPaidPlacement({ q, sortBy }),
      }).catch(() => []),
      getCachedToolsStats().catch(() => ({ totalCount: 0, totalBuilds: 0 })),
      getCachedToolCategories().catch(() => []),
      hasTextQuery ? countTools(filters).catch(() => 0) : 0,
      showsUpcoming
        ? searchListings(ITEM_KIND.TOOL, q!, { upcomingOnly: true }).catch(
            () => []
          )
        : [],
    ])

  const matchedCategory = category
    ? categories.find(
        (c) =>
          c.slug.toLowerCase() === category.toLowerCase() ||
          c.name.toLowerCase() === category.toLowerCase()
      )
    : undefined

  const effectiveTotalCount = hasTextQuery
    ? Math.max(searchCount, initialTools.length)
    : (matchedCategory?.count ?? stats.totalCount)

  const totalPages = Math.max(1, Math.ceil(effectiveTotalCount / pageSize))

  if (category && !matchedCategory && !hasTextQuery && categories.length > 0) {
    permanentRedirect(getCategoryPath("tool"))
  }
  if (effectiveTotalCount > 0 && currentPage > totalPages) notFound()

  const collectionJsonLd = collectionPageSchema({
    name: category ? `${category} Tools` : "Developer Tools Directory",
    description: category
      ? `Browse all verified developer tools, APIs, and infrastructure in ${category}`
      : "Browse the complete directory of developer tools, APIs, and infrastructure",
    url: category
      ? toAbsoluteUrl(await resolveCategoryHubPath("tool", category))
      : `${SITE_CONFIG.url}/tools`,
    items: (initialTools as DbTool[]).map((t) => ({
      name: t.name,
      url: `${SITE_CONFIG.url}${ROUTES.TOOL(t.slug)}`,
      description: t.tagline,
    })),
  })

  const unifiedJsonLd = buildEntityGraph([breadcrumbs, collectionJsonLd])
  const toolsList = (initialTools ?? []) as DbTool[]

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(unifiedJsonLd) }}
      />
      <div className="relative flex min-h-full flex-col bg-slate-50/50">
        <ToolsHero
          heading={
            hasTextQuery
              ? `Tools matching “${q}”`
              : category
                ? `${category} Tools & APIs`
                : "Developer Tools Directory"
          }
          description={
            category
              ? `Browse all verified developer tools, APIs, and infrastructure in the ${category} category.`
              : "Browse the complete directory of developer tools, APIs, and building blocks powering modern applications."
          }
          aiPrompt={AI_PROMPTS.tools}
        />

        <ToolsDirectoryContent
          key={`${category ?? "all"}-${q ?? ""}-${pricing ?? "all"}-${sortBy}-${currentPage}`}
          initialCategory={category}
          initialQuery={q}
          initialPricing={pricing ?? "all"}
          initialSortBy={sortBy}
          initialPage={currentPage}
          totalPages={totalPages}
          initialTools={toolsList}
          upcomingMatches={upcomingMatches}
          totalCount={effectiveTotalCount}
          totalBuilds={stats.totalBuilds}
        />
      </div>
    </>
  )
}
