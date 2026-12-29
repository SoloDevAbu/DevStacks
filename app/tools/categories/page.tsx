import type { Metadata } from "next"
import { getToolCategories } from "@/db/queries/categories/list"
import { getCachedToolsStats } from "@/db/queries/tools/list"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { PageHeader } from "@/components/shared/page-header"
import { AI_PROMPTS } from "@/lib/prompts"
import { pageHeaderMeta } from "@/utils/styles"
import { CategoryTable } from "@/components/categories/category-table"
import { CategoryFaqSection } from "@/components/shared/category-faqs"
import { TOOL_CATEGORY_FAQS } from "@/constants/faqs"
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
  const title = `Developer Tool Categories: APIs, Infra & SDKs`
  const description = `Explore all verified developer tool categories, APIs, frameworks, and infrastructure on ${SITE_CONFIG.name}. Browse ecosystem categories ranked by production builds and upvotes.`
  const canonicalUrl = `${SITE_CONFIG.url}${ROUTES.TOOL_CATEGORIES}`

  return {
    title,
    description,
    keywords: [
      "developer tools categories",
      "API categories",
      "devtools directory",
      "developer infrastructure categories",
      "software architecture categories",
      "backend as a service categories",
      "database tools directory",
      "authentication APIs list",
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

const ToolCategoriesPage = async () => {
  const [categories, stats] = await Promise.all([
    getToolCategories().catch(() => []),
    getCachedToolsStats().catch(() => ({ totalCount: 0, totalBuilds: 0 })),
  ])

  const canonicalUrl = `${SITE_CONFIG.url}${ROUTES.TOOL_CATEGORIES}`

  const breadcrumbs = breadcrumbSchema([
    { name: "Home", url: SITE_CONFIG.url },
    { name: "Tools", url: `${SITE_CONFIG.url}${ROUTES.TOOLS}` },
    { name: "Categories", url: canonicalUrl },
  ])

  const collectionLd = collectionPageSchema({
    name: "Developer Tools Categories",
    description:
      "Directory of developer tool categories, APIs, and infrastructure layers.",
    url: canonicalUrl,
    items: categories.map((cat) => ({
      name: `${cat.name} Developer Tools`,
      url: `${SITE_CONFIG.url}${ROUTES.TOOL_CATEGORY(cat.slug)}`,
      description: `Browse verified ${cat.name} developer tools, APIs, and building blocks.`,
    })),
  })

  const faqLd = faqSchema(TOOL_CATEGORY_FAQS)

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
            { name: "Tools", href: ROUTES.TOOLS },
            { name: "Categories" },
          ]}
        />
        <PageHeader
          variant="tools"
          heading="Developer Tools Categories"
          description="Explore the developer ecosystem categorized by function. Find the right API, SDK, database, authentication provider, or cloud infrastructure layer for your next build."
          aiPrompt={AI_PROMPTS.toolCategories}
          askAiLabel="ASK AI ABOUT CATEGORIES"
          metrics={
            <p className={pageHeaderMeta}>
              <span>{categories.length} categories</span>
              <span>{stats.totalCount} verified tools</span>
            </p>
          }
        />

        <CategoryTable type="tools" categories={categories} />
        <CategoryFaqSection
          title="Tool Categories Guidelines & FAQs"
          description="Frequently asked questions about developer tool categorization, suggestions, and ranking."
          faqs={TOOL_CATEGORY_FAQS}
          theme="indigo"
        />
      </div>
    </>
  )
}

export default ToolCategoriesPage
