import type { Metadata } from "next"
import { ProductsHero } from "@/components/products/products-hero"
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
  countProducts,
  getProducts,
  getCachedProducts,
  getCachedProductsStats,
} from "@/db/queries/products/list"
import { getCachedProductCategories } from "@/db/queries/categories/list"
import type { DbProduct } from "@/types/entities"
import { ProductsDirectoryContent } from "./products-content"
import type { ProductSortOption } from "@/components/products/products-filter-bar"
import { resolveCategoryHubPath } from "@/lib/catalog/category-url"
import { usesPaidPlacement } from "@/lib/rankings/placement"
import { indexingRobots, isListViewIndexable } from "@/utils/indexing"
import { getCategoryPath, toAbsoluteUrl } from "@/utils/urls"
import { notFound, permanentRedirect } from "next/navigation"

export type ProductsSearchParams = {
  category?: string
  q?: string
  pricing?: string
  sortBy?: ProductSortOption
  page?: string
}

export const getProductsMetadata = async (
  searchParams: ProductsSearchParams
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
    ? `${category} Developer Products & Software${currentPage > 1 ? ` (Page ${currentPage})` : ""}`
    : q
      ? `Search "${q}" Developer Products`
      : filterSuffix.length > 0
        ? `Developer Products (${filterSuffix})`
        : `Developer Products Directory & Tech Stacks`

  const title = baseTitle

  const description = category
    ? `Browse developer-built products and software in the ${category} category on ${SITE_CONFIG.name}. Explore built-with tech stacks, likes, and community reviews.`
    : `Browse software products, SaaS and AI apps on ${SITE_CONFIG.name}. ${PROMOTED_FIRST_RANKED_BY} community likes. See the tech stack behind each one.`

  const cleanCategory = category?.trim()

  let canonicalUrl = `${SITE_CONFIG.url}/products`
  if (cleanCategory) {
    canonicalUrl = toAbsoluteUrl(
      await resolveCategoryHubPath("product", cleanCategory)
    )
  } else if (currentPage > 1) {
    canonicalUrl = `${SITE_CONFIG.url}/products?page=${currentPage}`
  }

  const ogImageUrl = SITE_CONFIG.ogImageUrl

  return {
    title,
    description,
    keywords: category
      ? [
          category,
          `${category} software`,
          `${category} products`,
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

export const ProductsDirectory = async ({
  searchParams,
}: {
  searchParams: ProductsSearchParams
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
    { name: "Products", url: `${SITE_CONFIG.url}/products` },
  ]
  if (category) {
    breadcrumbItems.push({
      name: `${category} Products`,
      url: toAbsoluteUrl(await resolveCategoryHubPath("product", category)),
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

  const [initialProducts, stats, categories, searchCount, upcomingMatches] =
    await Promise.all([
      (hasTextQuery ? getProducts : getCachedProducts)({
        ...filters,
        sortBy: sortBy === "upvotes" ? "likes" : sortBy,
        limit: pageSize,
        page: currentPage,
        promotedFirst: usesPaidPlacement({ q, sortBy }),
      }).catch(() => []),
      getCachedProductsStats().catch(() => ({ totalCount: 0, totalLikes: 0 })),
      getCachedProductCategories().catch(() => []),
      hasTextQuery ? countProducts(filters).catch(() => 0) : 0,
      showsUpcoming
        ? searchListings(ITEM_KIND.PRODUCT, q!, { upcomingOnly: true }).catch(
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
    ? Math.max(searchCount, initialProducts.length)
    : (matchedCategory?.count ?? stats.totalCount)

  const totalPages = Math.max(1, Math.ceil(effectiveTotalCount / pageSize))

  if (category && !matchedCategory && !hasTextQuery && categories.length > 0) {
    permanentRedirect(getCategoryPath("product"))
  }
  if (effectiveTotalCount > 0 && currentPage > totalPages) notFound()

  const collectionJsonLd = collectionPageSchema({
    name: category ? `${category} Products` : "Products Directory",
    description: category
      ? `Browse all verified developer products and tools in ${category}`
      : "Browse the complete directory of developer tools and software products",
    url: category
      ? toAbsoluteUrl(await resolveCategoryHubPath("product", category))
      : `${SITE_CONFIG.url}/products`,
    items: (initialProducts as DbProduct[]).map((p) => ({
      name: p.name,
      url: `${SITE_CONFIG.url}${ROUTES.PRODUCT(p.slug)}`,
      description: p.tagline,
    })),
  })

  const unifiedJsonLd = buildEntityGraph([breadcrumbs, collectionJsonLd])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(unifiedJsonLd) }}
      />
      <div className="relative flex min-h-full flex-col bg-slate-50/50">
        <ProductsHero
          heading={
            hasTextQuery
              ? `Products matching “${q}”`
              : category
                ? `${category} Products & Software`
                : "Products Directory"
          }
          description={
            category
              ? `Browse all verified developer products and software tools in the ${category} category.`
              : "Browse the complete directory of developer tools, APIs, and software products."
          }
          aiPrompt={AI_PROMPTS.products}
        />

        <ProductsDirectoryContent
          key={`${category ?? "all"}-${q ?? ""}-${pricing ?? "all"}-${sortBy}-${currentPage}`}
          initialCategory={category}
          initialQuery={q}
          initialPricing={pricing ?? "all"}
          initialSortBy={sortBy}
          initialPage={currentPage}
          totalPages={totalPages}
          initialProducts={initialProducts as DbProduct[]}
          upcomingMatches={upcomingMatches}
          totalCount={effectiveTotalCount}
        />
      </div>
    </>
  )
}
