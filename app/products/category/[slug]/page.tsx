import type { Metadata } from "next"
import { notFound, permanentRedirect } from "next/navigation"
import Link from "next/link"
import {
  ArrowLeft,
  ChevronRight,
  Sparkles,
  FolderGit2,
  Hammer,
  Package,
  Globe,
} from "lucide-react"
import {
  getCategoryBySlug,
  getCategoryStats,
  getProductCategories,
} from "@/db/queries/categories/list"
import { getProducts } from "@/db/queries/products/list"
import { ProductCard } from "@/components/shared/product-card"
import { CrawlableCategoryBar } from "@/components/shared/crawlable-category-bar"
import {
  collectionPageSchema,
  breadcrumbSchema,
  buildEntityGraph,
  safeJsonLd,
} from "@/lib/seo/schema"
import { SITE_CONFIG } from "@/constants/site"
import { getProductCategoryStaticParams } from "@/lib/catalog/static-params"
import { PROMOTED_FIRST_RANKED_BY } from "@/constants/rankings"
import { ROUTES } from "@/constants/routes"
import { Badge } from "@/components/ui/badge"
import { LEGACY_CATEGORY_REDIRECTS } from "@/constants/categories"
import { indexingRobots, isCategoryIndexable } from "@/utils/indexing"

export const revalidate = 86400

export const generateStaticParams = getProductCategoryStaticParams

const getCategoryHeading = (categoryName: string) =>
  `${categoryName} Products & Software`

type ProductCategoryPageProps = {
  params: Promise<{ slug: string }>
}

export const generateMetadata = async (
  props: ProductCategoryPageProps
): Promise<Metadata> => {
  const { slug } = await props.params
  const category = await getCategoryBySlug(slug)

  if (!category) {
    if (LEGACY_CATEGORY_REDIRECTS[slug]) {
      permanentRedirect(
        ROUTES.PRODUCT_CATEGORY(LEGACY_CATEGORY_REDIRECTS[slug])
      )
    }
    return {
      title: "Category Not Found",
      robots: {
        index: false,
        follow: false,
      },
    }
  }

  const stats = await getCategoryStats(category.id)
  const isIndexable = isCategoryIndexable(stats.productCount)

  const baseTitle = getCategoryHeading(category.name)
  const title = baseTitle
  const description = `Explore ${stats.productCount} ${category.name} products on ${SITE_CONFIG.name}. ${PROMOTED_FIRST_RANKED_BY} community likes. See the tech stack behind each one.`
  const canonicalUrl = `${SITE_CONFIG.url}/products/category/${category.slug}`

  return {
    title,
    description,
    keywords: [
      `${category.name} software`,
      `${category.name} SaaS`,
      `${category.name} developer tools`,
      `best ${category.name} apps`,
      ...SITE_CONFIG.keywords,
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    robots: indexingRobots(isIndexable),
    openGraph: {
      title: `${baseTitle} | ${SITE_CONFIG.name}`,
      description,
      url: canonicalUrl,
      type: "website",
      siteName: SITE_CONFIG.name,
      images: [
        {
          url: SITE_CONFIG.ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${category.name} Products | ${SITE_CONFIG.name}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${baseTitle} | ${SITE_CONFIG.name}`,
      description,
      images: [SITE_CONFIG.ogImageUrl],
    },
  }
}

const CategoryProductsPage = async (props: ProductCategoryPageProps) => {
  const { slug } = await props.params
  const category = await getCategoryBySlug(slug)

  if (!category) {
    if (LEGACY_CATEGORY_REDIRECTS[slug]) {
      permanentRedirect(
        ROUTES.PRODUCT_CATEGORY(LEGACY_CATEGORY_REDIRECTS[slug])
      )
    }
    notFound()
  }

  const [productsList, stats, allCategories] = await Promise.all([
    getProducts({
      category: category.slug,
      limit: 100,
      sortBy: "likes",
      promotedFirst: true,
    }),
    getCategoryStats(category.id),
    getProductCategories(),
  ])

  const categoryUrl = `${SITE_CONFIG.url}/products/category/${category.slug}`
  const markdownTwinUrl = `${SITE_CONFIG.url}/api/md/products/category/${category.slug}`

  const breadcrumbs = breadcrumbSchema([
    { name: "Home", url: SITE_CONFIG.url },
    { name: "Products", url: `${SITE_CONFIG.url}${ROUTES.PRODUCTS}` },
    {
      name: "Categories",
      url: `${SITE_CONFIG.url}${ROUTES.PRODUCT_CATEGORIES}`,
    },
    { name: category.name, url: categoryUrl },
  ])

  const collectionLd = collectionPageSchema({
    name: getCategoryHeading(category.name),
    description: `Directory of products and SaaS platforms in the ${category.name} category, with the tech stack each one is built on.`,
    url: categoryUrl,
    items: productsList.map((p) => ({
      name: p.name,
      url: `${SITE_CONFIG.url}/products/${p.slug}`,
      description: p.tagline,
    })),
  })

  const unifiedLd = buildEntityGraph([breadcrumbs, collectionLd])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(unifiedLd) }}
      />

      <div className="flex min-h-screen flex-col bg-white">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="border-b border-dashed border-border bg-white px-6 py-3 text-xs font-medium text-slate-500 md:px-8"
        >
          <ol className="flex flex-wrap items-center gap-2">
            <li className="flex items-center gap-1">
              <Link
                href={ROUTES.HOME}
                className="flex items-center gap-1 transition-colors hover:text-slate-900"
              >
                <ArrowLeft className="size-3" />
                Home
              </Link>
            </li>
            <li className="flex items-center text-slate-400" aria-hidden="true">
              <ChevronRight className="size-3" />
            </li>
            <li className="flex items-center">
              <Link
                href={ROUTES.PRODUCTS}
                className="transition-colors hover:text-slate-900"
              >
                Products
              </Link>
            </li>
            <li className="flex items-center text-slate-400" aria-hidden="true">
              <ChevronRight className="size-3" />
            </li>
            <li className="flex items-center">
              <Link
                href={ROUTES.PRODUCT_CATEGORIES}
                className="transition-colors hover:text-slate-900"
              >
                Categories
              </Link>
            </li>
            <li className="flex items-center text-slate-400" aria-hidden="true">
              <ChevronRight className="size-3" />
            </li>
            <li className="flex items-center">
              <span
                className="font-semibold text-slate-900"
                aria-current="page"
              >
                {category.name}
              </span>
            </li>
          </ol>
        </nav>

        {/* Category Hero Header */}
        <header className="border-b border-dashed border-border bg-white px-6 py-8 md:px-8 md:py-10">
          <div className="flex flex-col gap-4">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl md:text-4xl">
              {getCategoryHeading(category.name)}
            </h1>

            <p className="max-w-3xl text-sm leading-relaxed font-normal text-slate-600 sm:text-base">
              Explore verified software products, indie SaaS applications, and
              developer tools in the{" "}
              <strong className="font-semibold text-slate-800">
                {category.name}
              </strong>{" "}
              space. {PROMOTED_FIRST_RANKED_BY} community upvotes.
            </p>

            {/* Live Ecosystem Telemetry */}
            <div className="mt-2 flex flex-wrap items-center gap-3 pt-2 text-xs font-medium text-slate-600">
              <Badge
                variant="outline"
                className="border-slate-300 bg-slate-50 px-2.5 py-1 text-slate-800"
              >
                <Package className="mr-1.5 size-3.5 text-blue-600" />
                {stats.productCount} Verified{" "}
                {stats.productCount === 1 ? "Product" : "Products"}
              </Badge>

              {stats.toolCount > 0 && (
                <Badge
                  variant="outline"
                  render={<Link href={ROUTES.TOOL_CATEGORY(category.slug)} />}
                  className="border-slate-300 bg-slate-50 px-2.5 py-1 text-slate-800"
                >
                  <Hammer className="mr-1.5 size-3.5 text-emerald-600" />
                  {stats.toolCount} {category.name}{" "}
                  {stats.toolCount === 1 ? "Tool" : "Tools"} →
                </Badge>
              )}

              {stats.freeCount > 0 && (
                <Badge
                  variant="outline"
                  className="border-slate-300 bg-slate-50 px-2.5 py-1 text-slate-800"
                >
                  <Sparkles className="mr-1.5 size-3.5 text-amber-600" />
                  {stats.freeCount} Free / Open Source Options
                </Badge>
              )}
            </div>

            {/* Machine/Agent Discovery bar */}
            <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
              <Globe className="size-3 text-slate-400" />
              <span>Machine representation:</span>
              <a
                href={markdownTwinUrl}
                className="font-mono text-blue-600 hover:underline"
              >
                /api/md/products/category/{category.slug}
              </a>
            </div>
          </div>
        </header>

        {/* Crawlable Sibling Categories */}
        <div className="border-b border-dashed border-border bg-slate-50/40 px-6 py-3 md:px-8">
          <CrawlableCategoryBar
            type="products"
            categories={allCategories}
            activeCategory={category.name}
          />
        </div>

        {/* Main Category Feed */}
        <div className="flex-1">
          {productsList.length > 0 ? (
            <div className="flex flex-col">
              {productsList.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={idx}
                  showMedals={false}
                  showTrendingBadge={false}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center md:px-8">
              <FolderGit2 className="mb-3 size-10 text-slate-400" />
              <h2 className="text-base font-semibold text-slate-800">
                No products cataloged in this category yet
              </h2>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Are you building a {category.name} product or SaaS? Be the first
                to launch it on {SITE_CONFIG.name}.
              </p>
              <div className="mt-4">
                <Link
                  href={ROUTES.SUBMIT_PRODUCT}
                  className="inline-flex items-center gap-1.5 rounded-none bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Launch a {category.name} Product
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

export default CategoryProductsPage
