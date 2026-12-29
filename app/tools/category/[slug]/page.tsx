import type { Metadata } from "next"
import { notFound, permanentRedirect } from "next/navigation"
import Link from "next/link"
import {
  getCategoryBySlug,
  getCategoryStats,
  getToolCategories,
} from "@/db/queries/categories/list"
import { getTools } from "@/db/queries/tools/list"
import { EmptyListCta } from "@/components/shared/empty-list-cta"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { PageHeader } from "@/components/shared/page-header"
import { ToolCard } from "@/components/shared/tool-card"
import { CrawlableCategoryBar } from "@/components/shared/crawlable-category-bar"
import {
  collectionPageSchema,
  breadcrumbSchema,
  buildEntityGraph,
  safeJsonLd,
} from "@/lib/seo/schema"
import { SITE_CONFIG } from "@/constants/site"
import { getToolCategoryStaticParams } from "@/lib/catalog/static-params"
import { PROMOTED_FIRST_RANKED_BY } from "@/constants/rankings"
import { AI_PROMPTS } from "@/lib/prompts"
import { inlineTextLink, pageHeaderMeta } from "@/utils/styles"
import { ROUTES } from "@/constants/routes"
import { LEGACY_CATEGORY_REDIRECTS } from "@/constants/categories"
import { indexingRobots, isCategoryIndexable } from "@/utils/indexing"

export const revalidate = 86400

export const generateStaticParams = getToolCategoryStaticParams

type CategoryPageProps = {
  params: Promise<{ slug: string }>
}

export const generateMetadata = async (
  props: CategoryPageProps
): Promise<Metadata> => {
  const { slug } = await props.params
  const category = await getCategoryBySlug(slug)

  if (!category) {
    if (LEGACY_CATEGORY_REDIRECTS[slug]) {
      permanentRedirect(ROUTES.TOOL_CATEGORY(LEGACY_CATEGORY_REDIRECTS[slug]))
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
  const isIndexable = isCategoryIndexable(stats.toolCount)

  const baseTitle = `${category.name} Developer Tools & APIs`
  const title = baseTitle
  const description = `Explore ${stats.toolCount} ${category.name} developer tools and APIs on ${SITE_CONFIG.name}. ${PROMOTED_FIRST_RANKED_BY} the number of products built with them.`
  const canonicalUrl = `${SITE_CONFIG.url}/tools/category/${category.slug}`

  return {
    title,
    description,
    keywords: [
      `${category.name} developer tools`,
      `${category.name} APIs`,
      `${category.name} libraries`,
      `open source ${category.name}`,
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
          alt: `${category.name} Developer Tools | ${SITE_CONFIG.name}`,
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

const CategoryToolsPage = async (props: CategoryPageProps) => {
  const { slug } = await props.params
  const category = await getCategoryBySlug(slug)

  if (!category) {
    if (LEGACY_CATEGORY_REDIRECTS[slug]) {
      permanentRedirect(ROUTES.TOOL_CATEGORY(LEGACY_CATEGORY_REDIRECTS[slug]))
    }
    notFound()
  }

  const [toolsList, stats, allCategories] = await Promise.all([
    getTools({
      category: category.slug,
      limit: 100,
      sortBy: "builds",
      promotedFirst: true,
    }),
    getCategoryStats(category.id),
    getToolCategories(),
  ])

  const categoryUrl = `${SITE_CONFIG.url}/tools/category/${category.slug}`
  const markdownTwinUrl = `${SITE_CONFIG.url}/api/md/tools/category/${category.slug}`

  const breadcrumbs = breadcrumbSchema([
    { name: "Home", url: SITE_CONFIG.url },
    { name: "Tools", url: `${SITE_CONFIG.url}${ROUTES.TOOLS}` },
    { name: "Categories", url: `${SITE_CONFIG.url}${ROUTES.TOOL_CATEGORIES}` },
    { name: category.name, url: categoryUrl },
  ])

  const collectionLd = collectionPageSchema({
    name: `${category.name} Developer Tools & Infrastructure`,
    description: `Directory of developer tools, frameworks, and APIs in the ${category.name} ecosystem.`,
    url: categoryUrl,
    items: toolsList.map((t) => ({
      name: t.name,
      url: `${SITE_CONFIG.url}/tools/${t.slug}`,
      description: t.tagline,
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
            { name: "Tools", href: ROUTES.TOOLS },
            { name: "Categories", href: ROUTES.TOOL_CATEGORIES },
            { name: category.name },
          ]}
        />
        <PageHeader
          variant="tools"
          heading={`${category.name} Developer Tools & APIs`}
          description={`Explore verified developer tools, SDKs, and infrastructure layers in the ${category.name} space. ${PROMOTED_FIRST_RANKED_BY} the number of products built with them.`}
          aiPrompt={AI_PROMPTS.toolCategory(category.name)}
          askAiLabel={`ASK AI ABOUT ${category.name.toUpperCase()}`}
          metrics={
            <div className={pageHeaderMeta}>
              <span>
                {stats.toolCount} verified{" "}
                {stats.toolCount === 1 ? "tool" : "tools"}
              </span>
              <span>
                {stats.totalBuilds.toLocaleString()} production builds
              </span>
              {stats.openSourceCount > 0 && (
                <span>{stats.openSourceCount} open source options</span>
              )}
              {stats.productCount > 0 && (
                <Link
                  href={ROUTES.PRODUCT_CATEGORY(category.slug)}
                  className={inlineTextLink}
                >
                  {stats.productCount} {category.name}{" "}
                  {stats.productCount === 1 ? "product" : "products"} →
                </Link>
              )}
              <a href={markdownTwinUrl} className={inlineTextLink}>
                View as Markdown
              </a>
            </div>
          }
        />

        <CrawlableCategoryBar
          type="tools"
          categories={allCategories}
          activeCategory={category.name}
        />

        {toolsList.length > 0 ? (
          toolsList.map((tool, index) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              index={index}
              showMedals={false}
              showTrendingBadge={false}
            />
          ))
        ) : (
          <EmptyListCta
            title="No tools cataloged in this category yet"
            description={`Are you building a ${category.name} tool or API? Be the first to showcase it on ${SITE_CONFIG.name}.`}
            action={{
              label: `Submit a ${category.name} tool`,
              href: ROUTES.SUBMIT_TOOL,
            }}
          />
        )}
      </div>
    </>
  )
}

export default CategoryToolsPage
