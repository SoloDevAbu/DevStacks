import type { Metadata } from "next"
import Link from "next/link"
import {
  getCachedProducts,
  getCachedProductsStats,
} from "@/db/queries/products/list"
import { getCachedProductCategories } from "@/db/queries/categories/list"
import { ProductCard } from "@/components/shared/product-card"
import { CategoryFaqSection } from "@/components/shared/category-faqs"
import { CtaLinks } from "@/components/shared/cta-links"
import { DashedTable } from "@/components/shared/dashed-table"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { PageHeader } from "@/components/shared/page-header"
import { PageSection } from "@/components/shared/page-section"
import {
  breadcrumbSchema,
  collectionPageSchema,
  buildEntityGraph,
  safeJsonLd,
} from "@/lib/seo/schema"
import { cn } from "@/lib/utils"
import { LAUNCH_GOES_LIVE_RULE } from "@/constants/listing-refund"
import { SITE_CONFIG } from "@/constants/site"
import { LAUNCHNESTS_FACTS } from "@/constants/comparisons/launchnests"
import { ROUTES } from "@/constants/routes"
import { AI_PROMPTS } from "@/lib/prompts"
import {
  bulletDot,
  bulletItem,
  bulletList,
  dashedLinkMeta,
  dashedLinkTitle,
  dashedRowCell,
  dashedRowGrid,
  dashedRowItem,
  pageHeaderMeta,
  pageRow,
  pageRowTitle,
  sectionFooterLink,
} from "@/utils/styles"

export const revalidate = 86400

export const metadata: Metadata = {
  title: "SaaS Directory: Discover & Submit Products",
  description:
    "Explore the curated directory of verified SaaS products, indie software tools, and tech-stack architectures. Submit your SaaS for permanent discovery, Do-Follow backlinks, and AI agent citations.",
  keywords: [
    "saas directory",
    "submit saas",
    "software directory",
    "best saas tools 2026",
    "saas listing sites",
    "indie saas directory",
    "where to submit saas",
    "saas launch platform",
    "free saas directories",
    ...SITE_CONFIG.keywords,
  ],
  alternates: {
    canonical: `${SITE_CONFIG.url}/saas-directory`,
  },
  openGraph: {
    title: `SaaS Directory — Discover & Submit Software Products (${new Date().getFullYear()}) | ${SITE_CONFIG.name}`,
    description:
      "Curated directory of verified SaaS products, indie software tools, and live tech stacks. Submit your product for continuous discovery.",
    url: `${SITE_CONFIG.url}/saas-directory`,
    type: "website",
    siteName: SITE_CONFIG.name,
    images: [
      {
        url: SITE_CONFIG.ogImageUrl,
        width: 1200,
        height: 630,
        alt: `SaaS Directory | ${SITE_CONFIG.name}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `SaaS Directory — Discover & Submit Software (${new Date().getFullYear()})`,
    description:
      "Curated directory of verified SaaS products, indie software tools, and live tech stacks.",
    images: [SITE_CONFIG.ogImageUrl],
  },
  robots: {
    index: true,
    follow: true,
  },
}

const DIRECTORY_COMPARISONS = [
  {
    platform: "LaunchNests SaaS Directory",
    cost: LAUNCHNESTS_FACTS.cost,
    lifespan: "Perpetual static catalog",
    linkType: LAUNCHNESTS_FACTS.linkPolicy,
    techStack: "Two-way 'Built With' graph",
    aiReadiness: "/llms.txt + MCP server",
  },
  {
    platform: "Legacy Review Portals (G2/Capterra)",
    cost: "Free basic; $1,000s/mo enterprise",
    lifespan: "Perpetual review listing",
    linkType: "Redirects / No-Follow",
    techStack: "None",
    aiReadiness: "Restricted / Paywalled",
  },
  {
    platform: "24-Hour Launch Boards (Product Hunt)",
    cost: "Free core; high ad pricing",
    lifespan: "24 hours then archived",
    linkType: "Tracking redirect (/r/)",
    techStack: "None",
    aiReadiness: "Standard HTML only",
  },
  {
    platform: "Consumer AI Directories (CodeHype)",
    cost: "Free (long queue) or $39–$299",
    lifespan: "Category listings",
    linkType: "Profile backlink",
    techStack: "None",
    aiReadiness: "Standard HTML only",
  },
]

const COMPARISON_COLUMNS = [
  "Platform Type",
  "Submission Cost",
  "Discovery Lifespan",
  "Backlink Type",
  "Tech Stack",
  "AI Readiness",
]

const COMPARISON_ROWS = DIRECTORY_COMPARISONS.map(
  ({ platform, cost, lifespan, linkType, techStack, aiReadiness }) => [
    platform,
    cost,
    lifespan,
    linkType,
    techStack,
    aiReadiness,
  ]
)

const EDITORIAL_APPROVED = [
  "Live, functional SaaS products with active landing pages or sign-up flows.",
  "Developer tools, APIs, libraries, and open-source infrastructure.",
  "Transparent pricing information (Free, Freemium, or Paid tiers).",
  "Verified tech stacks connecting your product to underlying developer tools.",
]

const EDITORIAL_REJECTED = [
  "Empty landing pages with nothing more than an email capture form and no product.",
  "Low-quality link farms, spun affiliate pages, or spam aggregators.",
  "Websites with broken SSL certificates or malicious redirects.",
  "Duplicated submissions of identical products under different names.",
]

const EDITORIAL_STANDARDS = [
  { title: "Approved", items: EDITORIAL_APPROVED },
  { title: "Not approved", items: EDITORIAL_REJECTED },
]

const FAQS = [
  {
    question: "How long does it take for a SaaS submission to be reviewed?",
    answer: `Our team reviews submissions within 12 to 24 hours. ${LAUNCH_GOES_LIVE_RULE} It is then added to the sitemap and the /llms.txt AI feed.`,
  },
  {
    question: "Do I get a permanent Do-Follow SEO backlink?",
    answer:
      "Yes. All approved products on the Premium and Premium+ tiers receive a direct Do-Follow link to their site. Free listings get a nofollow link, or a Do-Follow link while the LaunchNests badge stays active on their site.",
  },
  {
    question: "What is the 'Built With' tech-stack graph?",
    answer:
      "When you submit your SaaS, you can tag the developer tools, databases, and APIs you built with (e.g. Next.js, Supabase, Stripe). Your product is then cross-promoted on those tools' ecosystem showcase pages.",
  },
  {
    question: "How does LaunchNests help with AI search visibility (GEO)?",
    answer:
      "Every page is mirrored with a raw Markdown twin endpoint (/api/md/*) and indexed into our /llms.txt and /llms-full.txt files. AI assistants like Cursor, ChatGPT, and Claude read these endpoints when answering user queries.",
  },
]

const SaasDirectoryPage = async () => {
  const currentYear = new Date().getFullYear()

  const [products, stats, categories] = await Promise.all([
    getCachedProducts({ limit: 12, sortBy: "likes" }),
    getCachedProductsStats(),
    getCachedProductCategories(),
  ])

  const breadcrumbs = breadcrumbSchema([
    { name: "Home", url: SITE_CONFIG.url },
    { name: "SaaS Directory", url: `${SITE_CONFIG.url}/saas-directory` },
  ])

  const collectionLd = collectionPageSchema({
    name: `Curated SaaS Directory (${currentYear})`,
    description: `Directory of verified SaaS platforms and indie software products ranked by community adoption.`,
    url: `${SITE_CONFIG.url}/saas-directory`,
    items: products.map((p) => ({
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
            { name: "SaaS Directory" },
          ]}
        />
        <PageHeader
          heading="Curated SaaS Directory for Modern Software & Indie Tools"
          description={`Discover SaaS products, indie developer utilities and AI applications. Every product in the ${SITE_CONFIG.name} SaaS Directory is reviewed by hand, ranked by community votes and linked to the tools it is built with.`}
          aiPrompt={AI_PROMPTS.saasDirectory}
          askAiLabel="ASK AI ABOUT THIS DIRECTORY"
          metrics={
            <>
              <CtaLinks
                primary={{
                  label: "Submit your SaaS for free",
                  href: ROUTES.SUBMIT_PRODUCT,
                }}
                secondary={{
                  label: "Explore all products",
                  href: ROUTES.PRODUCTS,
                }}
              />
              <p className={pageHeaderMeta}>
                <span>{stats.totalCount} products</span>
                <span>{categories.length} categories</span>
                <span>Reviewed in 12–24 hours</span>
              </p>
            </>
          }
        />

        <PageSection
          id="categories"
          title="Browse SaaS products by category"
          flush
        >
          <ul className={dashedRowGrid}>
            {categories.map((category) => (
              <li key={category.id} className={dashedRowCell}>
                <Link
                  href={ROUTES.PRODUCT_CATEGORY(category.slug)}
                  className={dashedRowItem}
                >
                  <h3 className={dashedLinkTitle}>{category.name}</h3>
                  <p className={dashedLinkMeta}>
                    {category.count}{" "}
                    {category.count === 1 ? "product" : "products"}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </PageSection>

        <PageSection
          id="top-products"
          title="Top rated SaaS products"
          description="Ranked by community votes."
          flush
        >
          {products.map((product, index) => (
            <ProductCard key={product.id} product={product} index={index} />
          ))}
          <Link href={ROUTES.PRODUCTS} className={sectionFooterLink}>
            View all {stats.totalCount} products →
          </Link>
        </PageSection>

        <PageSection
          id="directory-comparison"
          title={`${SITE_CONFIG.name} compared with traditional directories`}
          description="Cost, how long a listing lasts, link type and AI readiness."
          flush
        >
          <DashedTable
            columns={COMPARISON_COLUMNS}
            rows={COMPARISON_ROWS}
            highlightRow={0}
          />
        </PageSection>

        <PageSection
          id="guidelines"
          title="What gets approved"
          description="A person reviews every listing before it goes live."
          flush
        >
          <div className={dashedRowGrid}>
            {EDITORIAL_STANDARDS.map(({ title, items }) => (
              <div key={title} className={dashedRowCell}>
                <div className={cn(pageRow, "h-full")}>
                  <h3 className={pageRowTitle}>{title}</h3>
                  <ul className={bulletList}>
                    {items.map((item) => (
                      <li key={item} className={bulletItem}>
                        <span className={bulletDot} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </PageSection>

        <div id="faqs">
          <CategoryFaqSection
            title="Frequently asked questions about the SaaS directory"
            description="Listing your software, backlinks and review."
            faqs={FAQS}
          />
        </div>

        <PageSection
          title={`List your SaaS on ${SITE_CONFIG.name}`}
          description="Start with a free submission."
        >
          <CtaLinks
            primary={{ label: "Submit your SaaS", href: ROUTES.SUBMIT_PRODUCT }}
            secondary={{ label: "Compare plans", href: ROUTES.PRICING }}
          />
        </PageSection>
      </div>
    </>
  )
}

export default SaasDirectoryPage
