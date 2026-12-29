import type { Metadata } from "next"
import { getProductCategories } from "@/db/queries/categories/list"
import { getCachedProductsStats } from "@/db/queries/products/list"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { PageHeader } from "@/components/shared/page-header"
import { AI_PROMPTS } from "@/lib/prompts"
import { pageHeaderMeta } from "@/utils/styles"
import { CategoryTable } from "@/components/categories/category-table"
import { CategoryFaqSection } from "@/components/shared/category-faqs"
import { PRODUCT_CATEGORY_FAQS } from "@/constants/faqs"
import {
  collectionPageSchema,
  breadcrumbSchema,
  faqSchema,
  buildEntityGraph,
  safeJsonLd,
} from "@/lib/seo/schema"
import { SITE_CONFIG } from "@/constants/site"
import { ROUTES } from "@/constants/routes"

export const revalidate = 86400

export const generateMetadata = async (): Promise<Metadata> => {
  const title = `Software Product Categories: SaaS & AI Apps`
  const description = `Explore all verified software product categories, SaaS platforms, developer tools, and micro-apps on ${SITE_CONFIG.name}. Browse categories ranked by community upvotes and verified tech stacks.`
  const canonicalUrl = `${SITE_CONFIG.url}${ROUTES.PRODUCT_CATEGORIES}`

  return {
    title,
    description,
    keywords: [
      "software product categories",
      "SaaS categories",
      "AI products directory",
      "developer products categories",
      "indie hacker products",
      "micro SaaS directory",
      "web applications list",
      ...SITE_CONFIG.keywords,
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      title: `${title} | ${SITE_CONFIG.name}`,
      description,
      url: canonicalUrl,
      siteName: SITE_CONFIG.name,
      type: "website",
      images: [
        {
          url: SITE_CONFIG.ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${title} | ${SITE_CONFIG.name}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_CONFIG.name}`,
      description,
      images: [SITE_CONFIG.ogImageUrl],
    },
  }
}

const ProductCategoriesPage = async () => {
  const [categories, stats] = await Promise.all([
    getProductCategories().catch(() => []),
    getCachedProductsStats().catch(() => ({ totalCount: 0, totalLikes: 0 })),
  ])

  const canonicalUrl = `${SITE_CONFIG.url}${ROUTES.PRODUCT_CATEGORIES}`

  const breadcrumbs = breadcrumbSchema([
    { name: "Home", url: SITE_CONFIG.url },
    { name: "Products", url: `${SITE_CONFIG.url}${ROUTES.PRODUCTS}` },
    { name: "Categories", url: canonicalUrl },
  ])

  const collectionLd = collectionPageSchema({
    name: "Software Product Categories",
    description:
      "Directory of software product categories, SaaS tools, and applications.",
    url: canonicalUrl,
    items: categories.map((cat) => ({
      name: `${cat.name} Software Products`,
      url: `${SITE_CONFIG.url}${ROUTES.PRODUCT_CATEGORY(cat.slug)}`,
      description: `Browse verified ${cat.name} software products, SaaS tools, and applications.`,
    })),
  })

  const faqLd = faqSchema(PRODUCT_CATEGORY_FAQS)

  const unifiedLd = buildEntityGraph([breadcrumbs, collectionLd, faqLd])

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
            { name: "Categories" },
          ]}
        />
        <PageHeader
          variant="products"
          heading="Software Product Categories"
          description="Explore products, SaaS applications, developer tooling, and micro-businesses across various industries. Discover what other founders are building and which tech stacks power them."
          aiPrompt={AI_PROMPTS.productCategories}
          askAiLabel="ASK AI ABOUT CATEGORIES"
          metrics={
            <p className={pageHeaderMeta}>
              <span>{categories.length} categories</span>
              <span>{stats.totalCount} verified products</span>
            </p>
          }
        />

        <CategoryTable type="products" categories={categories} />
        <CategoryFaqSection
          title="Product Categories Guidelines & FAQs"
          description="Frequently asked questions about software product categorization, launching, and ranking."
          faqs={PRODUCT_CATEGORY_FAQS}
          theme="violet"
        />
      </div>
    </>
  )
}

export default ProductCategoriesPage
