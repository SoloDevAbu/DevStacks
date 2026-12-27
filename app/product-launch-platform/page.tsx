import type { Metadata } from "next"
import Link from "next/link"
import { getCachedProductsStats } from "@/db/queries/products/list"
import { getCachedToolsStats } from "@/db/queries/tools/list"
import { CategoryFaqSection } from "@/components/shared/category-faqs"
import { CtaLinks } from "@/components/shared/cta-links"
import { DashedTable } from "@/components/shared/dashed-table"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { PageHeader } from "@/components/shared/page-header"
import { PageSection } from "@/components/shared/page-section"
import {
  breadcrumbSchema,
  buildEntityGraph,
  safeJsonLd,
} from "@/lib/seo/schema"
import { cn } from "@/lib/utils"
import { PAID_WEEK_CHOICE } from "@/constants/plans"
import { SITE_CONFIG } from "@/constants/site"
import { ROUTES } from "@/constants/routes"
import { AI_PROMPTS } from "@/lib/prompts"
import {
  PREMIUM_PLUS_PRICE,
  PREMIUM_PRICE,
} from "@/constants/comparisons/launchnests"
import {
  bulletDot,
  bulletItem,
  bulletList,
  dashedRowCell,
  dashedRowGrid,
  pageHeaderMeta,
  pageRow,
  pageRowText,
  pageRowTitle,
  smallTextLink,
} from "@/utils/styles"

export const revalidate = 86400

export const metadata: Metadata = {
  title: "Product Launch Platform for SaaS & Dev Tools",
  description:
    "Launch your SaaS, developer tool or AI app on LaunchNests: a week on the homepage, a permanent listing, and a dofollow link while our badge is live.",
  keywords: [
    "product launch platform",
    "where to launch product",
    "software launch platform",
    "saas launch platform",
    "dev tool launch",
    "launch indie product",
    "product launch directory 2026",
    "submit product launch",
    "best product launch sites",
    ...SITE_CONFIG.keywords,
  ],
  alternates: {
    canonical: `${SITE_CONFIG.url}/product-launch-platform`,
  },
  openGraph: {
    title: `Product Launch Platform — Perpetual Discovery for Software & Tools (${new Date().getFullYear()}) | ${SITE_CONFIG.name}`,
    description:
      "A modern product launch platform pairing weekly launch momentum with permanent directory discovery, tech-stack graphs, and AI agent readiness.",
    url: `${SITE_CONFIG.url}/product-launch-platform`,
    type: "website",
    siteName: SITE_CONFIG.name,
    images: [
      {
        url: SITE_CONFIG.ogImageUrl,
        width: 1200,
        height: 630,
        alt: `Product Launch Platform | ${SITE_CONFIG.name}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `Product Launch Platform (${new Date().getFullYear()})`,
    description:
      "Launch your SaaS, dev tool, or AI app on LaunchNests for permanent discovery.",
    images: [SITE_CONFIG.ogImageUrl],
  },
  robots: {
    index: true,
    follow: true,
  },
}

const DISCOVERY_CHANNELS = [
  {
    title: "A full launch week",
    description:
      "Your launch stays on the homepage for seven days, ranked by community votes, instead of a single day.",
    actionLabel: "See this week's launches",
    actionHref: ROUTES.HOME,
  },
  {
    title: "Permanent category pages",
    description:
      "After launch week, your listing stays on its category page, where people and search engines can still find it.",
    actionLabel: "Browse categories",
    actionHref: ROUTES.CATEGORIES,
  },
  {
    title: "Built With links",
    description:
      "Tag the tools in your stack, and your product appears on the page of every tool, database and API it uses.",
    actionLabel: "See popular building blocks",
    actionHref: ROUTES.DISCOVER_POPULAR_BUILDING_BLOCKS,
  },
  {
    title: "Readable by AI assistants",
    description:
      "Listings are also published in llms.txt, as Markdown pages and through an MCP server, so AI assistants can read them.",
    actionLabel: "Open llms.txt",
    actionHref: ROUTES.LLMS_TXT,
  },
]

const LAUNCH_STEPS = [
  {
    title: "1. Before launch week",
    steps: [
      "Submit one to two weeks early.",
      "Tag your tech stack to get your Built With links.",
      "Check your social preview image and tagline.",
      "Set up analytics so you can see which visits and sign-ups come from the launch.",
    ],
  },
  {
    title: "2. During launch week",
    steps: [
      "Share your LaunchNests page on X, LinkedIn and in your newsletter.",
      "Reply to early comments and feedback.",
      "Post on Show HN and in developer subreddits that fit your product.",
      "Add the LaunchNests badge to your site.",
    ],
  },
  {
    title: "3. After launch week",
    steps: [
      "Your listing stays on its category page with no monthly fee.",
      "Builders can keep finding your product through the tools you tagged.",
      "Keep your listing up to date when you ship something new.",
    ],
  },
]

// Competitor values come from each site's own pages; see the comparison pages for sources.
const PLATFORM_COMPARISON = [
  {
    feature: "Launch Window",
    launchNests: "One week, then a permanent listing",
    productHunt: "One day (Pacific time)",
    devHunt: "One week",
    uneed: "Launch day, then rolling leaderboards",
  },
  {
    feature: "Free Launch Timing",
    launchNests: "Next week with free slots",
    productHunt: "Tomorrow to 30 days ahead",
    devHunt: "No free launch week (free listing only)",
    uneed: "At least 50 days out",
  },
  {
    feature: "Free Dofollow Link",
    launchNests: "While the badge is live",
    productHunt: "Not stated",
    devHunt: "No (nofollow)",
    uneed: "Upvote score of 20+",
  },
  {
    feature: "Paid Option",
    launchNests: `${PREMIUM_PRICE} / ${PREMIUM_PLUS_PRICE} one-time`,
    productHunt: "None; launching is free",
    devHunt: "$49 launch",
    uneed: "$19.99 / $39.99",
  },
  {
    feature: "Tech Stack Links",
    launchNests: "Yes ('Built With')",
    productHunt: "Shoutouts to tools used",
    devHunt: "Not in listing format",
    uneed: "Not in listing format",
  },
]

const COMPARISON_COLUMNS = [
  "Feature",
  SITE_CONFIG.name,
  "Product Hunt",
  "DevHunt",
  "Uneed",
]

const COMPARISON_ROWS = PLATFORM_COMPARISON.map(
  ({ feature, launchNests, productHunt, devHunt, uneed }) => [
    feature,
    launchNests,
    productHunt,
    devHunt,
    uneed,
  ]
)

const FAQS = [
  {
    question: "Is LaunchNests free to launch on?",
    answer: `Yes. Launching a software product or developer tool is free, and every submission is reviewed before it goes live. Free listings are nofollow by default and dofollow while the LaunchNests badge stays on your site. Premium (${PREMIUM_PRICE}) and Premium+ (${PREMIUM_PLUS_PRICE}) are one-time payments for choosing ${PAID_WEEK_CHOICE}, a permanent dofollow link and promoted placement.`,
  },
  {
    question: "Can I launch both SaaS products and developer tools?",
    answer:
      "Yes. LaunchNests lists both. If you are building an end-user SaaS, launch as a product. If you are building an API, library, or database, launch as a tool and developers can tag your tool in their builds.",
  },
  {
    question: "What makes LaunchNests different from 24-hour launch boards?",
    answer:
      "On a daily launch board, your product is on the front page for one day. On LaunchNests it gets a full week, then keeps a permanent listing on its category page and on the pages of the tools it is built with.",
  },
  {
    question: "How does the weekly launch cycle work?",
    answer:
      "Approved products launch together each week. Throughout the week, community members discover, test, upvote, and review your product. The top launches of the week, decided by community votes, earn a badge.",
  },
]

const ProductLaunchPlatformPage = async () => {
  const currentYear = new Date().getFullYear()

  const [productStats, toolStats] = await Promise.all([
    getCachedProductsStats(),
    getCachedToolsStats(),
  ])

  const totalCatalogItems = productStats.totalCount + toolStats.totalCount

  const breadcrumbs = breadcrumbSchema([
    { name: "Home", url: SITE_CONFIG.url },
    {
      name: "Product Launch Platform",
      url: `${SITE_CONFIG.url}/product-launch-platform`,
    },
  ])

  const pageLd = {
    "@type": "WebPage",
    "@id": `${SITE_CONFIG.url}/product-launch-platform#webpage`,
    url: `${SITE_CONFIG.url}/product-launch-platform`,
    name: `Product Launch Platform for Software & Dev Tools (${currentYear})`,
    description:
      "Modern product launch platform designed for continuous organic discovery, relational tech-stack graphs, and AI search engines.",
    isPartOf: {
      "@type": "WebSite",
      "@id": `${SITE_CONFIG.url}/#website`,
    },
  }

  const unifiedLd = buildEntityGraph([breadcrumbs, pageLd])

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
            { name: "Product Launch Platform" },
          ]}
        />
        <PageHeader
          heading="Product Launch Platform for SaaS and Developer Tools"
          description={`Launch your product on ${SITE_CONFIG.name} and get a full week on the homepage, then a permanent listing that people, search engines and AI assistants can keep finding.`}
          aiPrompt={AI_PROMPTS.productLaunchPlatform}
          askAiLabel="ASK AI ABOUT LAUNCHING"
          metrics={
            <>
              <CtaLinks
                primary={{
                  label: "Launch your product for free",
                  href: ROUTES.SUBMIT,
                }}
                secondary={{
                  label: "See this week's launches",
                  href: ROUTES.HOME,
                }}
              />
              <p className={pageHeaderMeta}>
                <span>{totalCatalogItems} products and tools listed</span>
                <span>Every submission is reviewed</span>
              </p>
            </>
          }
        />

        <PageSection
          id="distribution-engines"
          title="How people find your product"
          description="A full launch week first, then three ways people can keep finding you."
          flush
        >
          <ul className={dashedRowGrid}>
            {DISCOVERY_CHANNELS.map((channel) => (
              <li key={channel.title} className={dashedRowCell}>
                <div className={cn(pageRow, "h-full")}>
                  <h3 className={pageRowTitle}>{channel.title}</h3>
                  <p className={pageRowText}>{channel.description}</p>
                  <Link href={channel.actionHref} className={smallTextLink}>
                    {channel.actionLabel} →
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </PageSection>

        <PageSection
          id="launch-blueprint"
          title="How to plan your launch"
          description="What to do before, during and after your launch week."
          flush
        >
          {LAUNCH_STEPS.map(({ title, steps }) => (
            <div key={title} className={pageRow}>
              <h3 className={pageRowTitle}>{title}</h3>
              <ul className={bulletList}>
                {steps.map((step) => (
                  <li key={step} className={bulletItem}>
                    <span className={bulletDot} />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </PageSection>

        <PageSection
          id="platform-comparison"
          title={`${SITE_CONFIG.name} compared with other launch platforms`}
          description="Launch length, timing, links and price, side by side."
          flush
        >
          <DashedTable
            columns={COMPARISON_COLUMNS}
            rows={COMPARISON_ROWS}
            highlightColumn={1}
          />
        </PageSection>

        <div id="faqs">
          <CategoryFaqSection
            title="Frequently asked questions"
            description="Plans, review and how launch weeks work."
            faqs={FAQS}
          />
        </div>

        <PageSection
          title={`Launch your product on ${SITE_CONFIG.name}`}
          description="Launching is free, and every submission is reviewed before it goes live."
        >
          <CtaLinks
            primary={{ label: "Submit your product", href: ROUTES.SUBMIT }}
            secondary={{ label: "Compare plans", href: ROUTES.PRICING }}
          />
        </PageSection>
      </div>
    </>
  )
}

export default ProductLaunchPlatformPage
