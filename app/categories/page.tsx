import type { Metadata } from "next"
import Link from "next/link"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { PageHeader } from "@/components/shared/page-header"
import { ROUTES } from "@/constants/routes"
import { SITE_CONFIG } from "@/constants/site"
import { getAllCategories } from "@/db/queries/categories/list"
import { AI_PROMPTS } from "@/lib/prompts"
import {
  breadcrumbSchema,
  buildEntityGraph,
  collectionPageSchema,
  safeJsonLd,
} from "@/lib/seo/schema"
import { buildSocialMetadata } from "@/utils/seo"
import { getMainCategoryPath, toAbsoluteUrl } from "@/utils/urls"
import {
  categoryCountLink,
  categoryCountRow,
  categoryRow,
  compareLinkPill,
  dashedRowCell,
  dashedRowGrid,
  emptyListNotice,
  mainCategoryLink,
} from "@/utils/styles"

export const revalidate = 86400

const PAGE_URL = toAbsoluteUrl(ROUTES.CATEGORIES)
const PAGE_TITLE = "All Categories: Products & Dev Tools"
const PAGE_DESCRIPTION = `Browse every category on ${SITE_CONFIG.name} in one place, with the number of products and developer tools launched in each.`

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  ...buildSocialMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
  }),
}

const formatCount = (count: number, singular: string) =>
  `${count} ${count === 1 ? singular : `${singular}s`}`

const CategoriesPage = async () => {
  const categories = await getAllCategories().catch(() => [])

  const jsonLd = buildEntityGraph([
    breadcrumbSchema([
      { name: "Home", url: SITE_CONFIG.url },
      { name: "Categories", url: PAGE_URL },
    ]),
    collectionPageSchema({
      name: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      url: PAGE_URL,
      items: categories.map((category) => ({
        name: category.name,
        url: toAbsoluteUrl(getMainCategoryPath(category)),
        description: `${formatCount(category.productCount, "product")} and ${formatCount(category.toolCount, "developer tool")} in ${category.name}.`,
      })),
    }),
  ])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <div className="flex min-h-full flex-col bg-white">
        <PageBreadcrumb
          items={[{ name: "Home", href: ROUTES.HOME }, { name: "Categories" }]}
        />
        <PageHeader
          heading="Categories"
          description="Every category in one place, for both products and tools. Open a category, or go straight to its products or its tools."
          aiPrompt={AI_PROMPTS.categories}
          askAiLabel="ASK AI ABOUT CATEGORIES"
          metrics={
            <>
              <Link
                href={ROUTES.PRODUCT_CATEGORIES}
                className={compareLinkPill}
              >
                Product categories →
              </Link>
              <Link href={ROUTES.TOOL_CATEGORIES} className={compareLinkPill}>
                Tool categories →
              </Link>
            </>
          }
        />
        {categories.length === 0 ? (
          <p className={emptyListNotice}>No categories yet.</p>
        ) : (
          <ul className={dashedRowGrid}>
            {categories.map((category) => (
              <li key={category.id} className={dashedRowCell}>
                <div className={categoryRow}>
                  <h2>
                    <Link
                      href={getMainCategoryPath(category)}
                      className={mainCategoryLink}
                    >
                      {category.name}
                    </Link>
                  </h2>
                  <p className={categoryCountRow}>
                    {category.productCount > 0 && (
                      <Link
                        href={ROUTES.PRODUCT_CATEGORY(category.slug)}
                        className={categoryCountLink}
                      >
                        {formatCount(category.productCount, "product")}
                      </Link>
                    )}
                    {category.toolCount > 0 && (
                      <Link
                        href={ROUTES.TOOL_CATEGORY(category.slug)}
                        className={categoryCountLink}
                      >
                        {formatCount(category.toolCount, "tool")}
                      </Link>
                    )}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}

export default CategoriesPage
