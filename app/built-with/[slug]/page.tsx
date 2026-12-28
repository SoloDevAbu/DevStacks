import type { Metadata } from "next"
import { notFound, permanentRedirect } from "next/navigation"
import Link from "next/link"
import {
  resolveLaunchedTool,
  getProductsBuiltWithTool,
} from "@/lib/tools/resolve-tool"
import { getRelatedTools } from "@/db/queries/tools/get"
import { ProductCard } from "@/components/shared/product-card"
import { CtaLinks } from "@/components/shared/cta-links"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { PageHeader } from "@/components/shared/page-header"
import { PageSection } from "@/components/shared/page-section"
import { ToolSummaryRow } from "@/components/shared/tool-summary-row"
import { getCategoryPath, toAbsoluteUrl } from "@/utils/urls"
import { ToolCard } from "@/components/shared/tool-card"
import {
  breadcrumbSchema,
  collectionPageSchema,
  buildEntityGraph,
  safeJsonLd,
} from "@/lib/seo/schema"
import { SITE_CONFIG } from "@/constants/site"
import { getBuiltWithStaticParams } from "@/lib/catalog/static-params"
import { ROUTES } from "@/constants/routes"
import { AI_PROMPTS } from "@/lib/prompts"
import { isToolOpenSource } from "@/utils/alternatives"
import {
  inlineTextLink,
  pageHeaderMeta,
  pageRow,
  pageRowText,
  pageRowTitle,
  proseParagraph,
  sectionFooterLink,
} from "@/utils/styles"
import { indexingRobots, isBuiltWithIndexable } from "@/utils/indexing"
import { formatBuiltWithTitle } from "@/utils/seo"

export const revalidate = 86400

export const generateStaticParams = getBuiltWithStaticParams

type BuiltWithPageProps = {
  params: Promise<{ slug: string }>
}

export const generateMetadata = async (
  props: BuiltWithPageProps
): Promise<Metadata> => {
  const { slug } = await props.params
  const tool = await resolveLaunchedTool(slug)

  if (!tool) {
    return {
      title: "Showcase Not Found",
      robots: {
        index: false,
        follow: false,
      },
    }
  }

  const builtWithProducts = await getProductsBuiltWithTool(
    tool.slug,
    tool.name,
    50
  )
  const isIndexable = isBuiltWithIndexable(builtWithProducts.length)

  const baseTitle = formatBuiltWithTitle(tool.name)
  const title = baseTitle
  const description = `See ${builtWithProducts.length} products launched on ${SITE_CONFIG.name} that are built with ${tool.name}. Explore tech stacks, maker profiles, and architectures on ${SITE_CONFIG.name}.`
  const canonicalUrl = `${SITE_CONFIG.url}/built-with/${tool.slug}`

  return {
    title,
    description,
    keywords: [
      `apps built with ${tool.name}`,
      `built with ${tool.name}`,
      `${tool.name} showcase`,
      `${tool.name} examples`,
      `${tool.name} tech stack`,
      ...(tool.category ? [`${tool.category} products`] : []),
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
          alt: `Products Built With ${tool.name} | ${SITE_CONFIG.name}`,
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

const BuiltWithPage = async (props: BuiltWithPageProps) => {
  const { slug } = await props.params
  const tool = await resolveLaunchedTool(slug)

  if (!tool) {
    notFound()
  }

  const [builtWithProducts, relatedTools] = await Promise.all([
    getProductsBuiltWithTool(tool.slug, tool.name, 50),
    tool.categoryId
      ? getRelatedTools(tool.categoryId, tool.id, 4)
      : Promise.resolve([]),
  ])

  // Anti-thin circuit breaker: If 0 builds, redirect to the tool's main profile
  if (builtWithProducts.length === 0) {
    permanentRedirect(ROUTES.TOOL(tool.slug))
  }

  const pageUrl = `${SITE_CONFIG.url}/built-with/${tool.slug}`
  const markdownTwinUrl = `${SITE_CONFIG.url}/api/md/built-with/${tool.slug}`

  const toolStory = [
    { title: "Problem Solved", text: tool.problemStatement },
    { title: "Core Solution", text: tool.solution },
    { title: "Key Differentiator", text: tool.uniqueValue },
  ].filter(({ text }) => Boolean(text))

  const breadcrumbs = breadcrumbSchema([
    { name: "Home", url: SITE_CONFIG.url },
    { name: "Tools", url: `${SITE_CONFIG.url}/tools` },
    ...(tool.category
      ? [
          {
            name: tool.category,
            url: toAbsoluteUrl(getCategoryPath("tool", tool.categorySlug)),
          },
        ]
      : []),
    { name: tool.name, url: `${SITE_CONFIG.url}/tools/${tool.slug}` },
    { name: "Built With", url: pageUrl },
  ])

  const collectionLd = collectionPageSchema({
    name: `Products Built With ${tool.name}`,
    description: `Verified software and developer products utilizing ${tool.name} in production.`,
    url: pageUrl,
    items: builtWithProducts.map((p) => ({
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
            { name: "Tools", href: ROUTES.TOOLS },
            ...(tool.category
              ? [
                  {
                    name: tool.category,
                    href: getCategoryPath("tool", tool.categorySlug),
                  },
                ]
              : []),
            { name: tool.name, href: ROUTES.TOOL(tool.slug) },
            { name: "Built With" },
          ]}
        />
        <PageHeader
          variant="tools"
          heading={`Products Built With ${tool.name}`}
          description={`Products launched on ${SITE_CONFIG.name} whose makers list ${tool.name} in their tech stack.`}
          aiPrompt={AI_PROMPTS.builtWith(tool.name)}
          askAiLabel={`ASK AI ABOUT ${tool.name.toUpperCase()}`}
          metrics={
            <>
              <CtaLinks
                primary={{
                  label: "Submit your build",
                  href: ROUTES.SHOWCASE_TOOL(tool.slug),
                }}
                secondary={{
                  label: `Compare ${tool.name} alternatives`,
                  href: ROUTES.ALTERNATIVES(tool.slug),
                }}
              />
              <p className={pageHeaderMeta}>
                <span>
                  {builtWithProducts.length} verified{" "}
                  {builtWithProducts.length === 1 ? "product" : "products"}
                </span>
                <a href={markdownTwinUrl} className={inlineTextLink}>
                  View as Markdown
                </a>
              </p>
            </>
          }
        />

        <ToolSummaryRow tool={tool} isOpenSource={isToolOpenSource(tool)} />

        <PageSection
          title={`Verified Production Applications (${builtWithProducts.length})`}
          description="Ranked by community likes & adoption"
          flush
        >
          {builtWithProducts.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              index={index}
              showMedals={false}
              showTrendingBadge={false}
            />
          ))}
        </PageSection>

        <PageSection
          title={`Why Developers Choose ${tool.name} for Production`}
        >
          <p className={proseParagraph}>
            {tool.description ||
              tool.tagline ||
              `${tool.name} provides critical infrastructure for modern web applications and APIs.`}
          </p>
        </PageSection>

        {toolStory.map(({ title, text }) => (
          <div key={title} className={pageRow}>
            <h3 className={pageRowTitle}>{title}</h3>
            <p className={pageRowText}>{text}</p>
          </div>
        ))}

        <PageSection
          title={`Explore Related Tools in ${tool.category ?? "Developer Tools"}`}
          description="Compare tooling stacks, evaluate alternative libraries, and inspect competitor features."
          flush
        >
          {relatedTools.map((related, index) => (
            <ToolCard
              key={related.id}
              tool={related}
              index={index}
              showMedals={false}
              showTrendingBadge={false}
            />
          ))}
          {tool.category && (
            <Link
              href={getCategoryPath("tool", tool.categorySlug)}
              className={sectionFooterLink}
            >
              All {tool.category} tools →
            </Link>
          )}
        </PageSection>
      </div>
    </>
  )
}

export default BuiltWithPage
