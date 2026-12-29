import type { Metadata } from "next"
import { notFound, permanentRedirect } from "next/navigation"
import Link from "next/link"
import {
  getCategoryBySlug,
  getCategoryStats,
  getProductCategories,
} from "@/db/queries/categories/list"
import { getProducts } from "@/db/queries/products/list"
import { EmptyListCta } from "@/components/shared/empty-list-cta"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { PageHeader } from "@/components/shared/page-header"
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
import { AI_PROMPTS } from "@/lib/prompts"
import { inlineTextLink, pageHeaderMeta } from "@/utils/styles"
import { ROUTES } from "@/constants/routes"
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

      <div className="flex min-h-full flex-col bg-white">
        <PageBreadcrumb
          items={[
            { name: "Home", href: ROUTES.HOME },
            { name: "Products", href: ROUTES.PRODUCTS },
            { name: "Categories", href: ROUTES.PRODUCT_CATEGORIES },
            { name: category.name },
          ]}
        />
        <PageHeader
          variant="products"
          heading={getCategoryHeading(category.name)}
          description={`Explore verified software products, indie SaaS applications, and developer tools in the ${category.name} space. ${PROMOTED_FIRST_RANKED_BY} community upvotes.`}
          aiPrompt={AI_PROMPTS.productCategory(category.name)}
          askAiLabel={`ASK AI ABOUT ${category.name.toUpperCase()}`}
          metrics={
            <div className={pageHeaderMeta}>
              <span>
                {stats.productCount} verified{" "}
                {stats.productCount === 1 ? "product" : "products"}
              </span>
              {stats.freeCount > 0 && (
                <span>{stats.freeCount} free / open source options</span>
              )}
              {stats.toolCount > 0 && (
                <Link
                  href={ROUTES.TOOL_CATEGORY(category.slug)}
                  className={inlineTextLink}
                >
                  {stats.toolCount} {category.name}{" "}
                  {stats.toolCount === 1 ? "tool" : "tools"} →
                </Link>
              )}
              <a href={markdownTwinUrl} className={inlineTextLink}>
                View as Markdown
              </a>
            </div>
          }
        />

        <CrawlableCategoryBar
          type="products"
          categories={allCategories}
          activeCategory={category.name}
        />

        {productsList.length > 0 ? (
          productsList.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              index={index}
              showMedals={false}
              showTrendingBadge={false}
            />
          ))
        ) : (
          <EmptyListCta
            title="No products cataloged in this category yet"
            description={`Are you building a ${category.name} product or SaaS? Be the first to launch it on ${SITE_CONFIG.name}.`}
            action={{
              label: `Launch a ${category.name} product`,
              href: ROUTES.SUBMIT_PRODUCT,
            }}
          />
        )}
      </div>
    </>
  )
}

export default CategoryProductsPage
