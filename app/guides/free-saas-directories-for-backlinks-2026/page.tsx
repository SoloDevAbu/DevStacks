import type { Metadata } from "next"
import Link from "next/link"
import { CtaLinks } from "@/components/shared/cta-links"
import { DashedTable } from "@/components/shared/dashed-table"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { PageHeader } from "@/components/shared/page-header"
import { PageSection } from "@/components/shared/page-section"
import { RelatedGuides } from "@/components/shared/related-guides"
import { AI_PROMPTS } from "@/lib/prompts"
import { cn } from "@/lib/utils"
import {
  breadcrumbSchema,
  buildEntityGraph,
  safeJsonLd,
} from "@/lib/seo/schema"
import { SITE_CONFIG } from "@/constants/site"
import { ROUTES } from "@/constants/routes"
import { PREMIUM_PRICE } from "@/constants/comparisons/launchnests"
import {
  dashedRowCell,
  dashedRowGrid,
  inlineTextLink,
  monoLabel,
  pageHeaderMeta,
  pageRow,
  pageRowText,
  pageRowTitle,
  tableActionLink,
} from "@/utils/styles"

export const revalidate = 86400

const PAGE_TITLE = "Free SaaS Directories for Backlinks"
const PAGE_DESCRIPTION =
  "SaaS directories for backlinks and early users, compared by domain authority, price, link type and review time."

export const metadata: Metadata = {
  title: `${PAGE_TITLE} (${new Date().getFullYear()})`,
  description: PAGE_DESCRIPTION,
  keywords: [
    "free saas directories for backlinks",
    "saas directories list 2026",
    "submit saas for backlinks",
    "best directories to submit startup",
    "high da saas directories",
    "dofollow saas directories",
    "where to submit my saas",
    "saas backlink strategy",
    "free startup directories",
    ...SITE_CONFIG.keywords,
  ],
  alternates: {
    canonical: `${SITE_CONFIG.url}/guides/free-saas-directories-for-backlinks-2026`,
  },
  openGraph: {
    title: `${PAGE_TITLE} (${new Date().getFullYear()}) | ${SITE_CONFIG.name}`,
    description: PAGE_DESCRIPTION,
    url: `${SITE_CONFIG.url}/guides/free-saas-directories-for-backlinks-2026`,
    type: "article",
    siteName: SITE_CONFIG.name,
    images: [
      {
        url: SITE_CONFIG.ogImageUrl,
        width: 1200,
        height: 630,
        alt: `Free SaaS Directories Guide | ${SITE_CONFIG.name}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${PAGE_TITLE} (${new Date().getFullYear()})`,
    description: PAGE_DESCRIPTION,
    images: [SITE_CONFIG.ogImageUrl],
  },
  robots: {
    index: true,
    follow: true,
  },
}

interface DirectoryEntry {
  name: string
  url: string
  daEstimate: string
  linkType: string
  cost: string
  reviewTime: string
  bestFor: string
  highlight?: boolean
}

const DIRECTORIES: DirectoryEntry[] = [
  {
    name: "LaunchNests",
    url: "https://www.launchnests.com",
    daEstimate: "DA 30+ (Fast Growth)",
    linkType: "Do-Follow (badge or Premium)",
    cost: `Free / ${PREMIUM_PRICE} Premium`,
    reviewTime: "12–24 Hours",
    bestFor: "Software, Developer Tools, AI apps & tech stacks",
    highlight: true,
  },
  {
    name: "Product Hunt",
    url: "https://www.producthunt.com",
    daEstimate: "DA 91",
    linkType: "No-Follow / Redirect",
    cost: "Free",
    reviewTime: "Self-scheduled",
    bestFor: "24-hour viral launch spikes & venture startups",
  },
  {
    name: "DevHunt",
    url: "https://devhunt.org",
    daEstimate: "DA 45",
    linkType: "No-Follow (free) / Do-Follow ($49)",
    cost: "Free listing / $49 launch week",
    reviewTime: "Not stated",
    bestFor: "Open-source tools, developer utilities & APIs",
  },
  {
    name: "BetaList",
    url: "https://betalist.com",
    daEstimate: "DA 70",
    linkType: "Do-Follow (via redirect)",
    cost: "Paid; refunded if not selected",
    reviewTime: "Depends on plan",
    bestFor: "Pre-launch startups & private beta signups",
  },
  {
    name: "Uneed",
    url: "https://www.uneed.best",
    daEstimate: "DA 52",
    linkType: "Do-Follow (20+ votes)",
    cost: "Free / $19.99 / $39.99",
    reviewTime: "Free launch date 50+ days out",
    bestFor: "Indie hackers, solopreneurs & micro-SaaS",
  },
  {
    name: "MicroLaunch",
    url: "https://microlaunch.net",
    daEstimate: "DA 41",
    linkType: "Do-Follow (paid plans)",
    cost: "From $49 list price; free terms not stated",
    reviewTime: "Not stated",
    bestFor: "30-day launches for bootstrapped builders",
  },
  {
    name: "AlternativeTo",
    url: "https://alternativeto.net",
    daEstimate: "DA 82",
    linkType: "No-Follow",
    cost: "Free",
    reviewTime: "3–7 Days",
    bestFor: "Software comparisons against legacy incumbents",
  },
  {
    name: "SaaSHub",
    url: "https://www.saashub.com",
    daEstimate: "DA 68",
    linkType: "Do-Follow",
    cost: "Free",
    reviewTime: "1–3 Days",
    bestFor: "SaaS alternatives & software category indexing",
  },
  {
    name: "G2",
    url: "https://www.g2.com",
    daEstimate: "DA 90",
    linkType: "No-Follow / Redirect",
    cost: "Free basic listing",
    reviewTime: "2–5 Days",
    bestFor: "B2B enterprise validation & buyer reviews",
  },
  {
    name: "Capterra",
    url: "https://www.capterra.com",
    daEstimate: "DA 89",
    linkType: "No-Follow / Redirect",
    cost: "Free basic listing",
    reviewTime: "3–7 Days",
    bestFor: "Business software reviews & Gartner presence",
  },
  {
    name: "SourceForge",
    url: "https://sourceforge.net",
    daEstimate: "DA 93",
    linkType: "Do-Follow",
    cost: "Free",
    reviewTime: "Instant to 24h",
    bestFor: "Open source software, desktop apps & developer tooling",
  },
  {
    name: "Indie Hackers Product Directory",
    url: "https://www.indiehackers.com/products",
    daEstimate: "DA 84",
    linkType: "No-Follow",
    cost: "Free",
    reviewTime: "Instant",
    bestFor: "Community validation, revenue sharing & maker feedback",
  },
  {
    name: "PitchWall",
    url: "https://pitchwall.co",
    daEstimate: "DA 42",
    linkType: "Do-Follow",
    cost: "Free",
    reviewTime: "24–48 Hours",
    bestFor: "Startup pitching, early adopter traction & founder feedback",
  },
  {
    name: "StartupBase",
    url: "https://startupbase.io",
    daEstimate: "DA 46",
    linkType: "Do-Follow",
    cost: "Free",
    reviewTime: "3–5 Days",
    bestFor: "Early stage tech startups & founder profiles",
  },
  {
    name: "Launching Next",
    url: "https://www.launchingnext.com",
    daEstimate: "DA 51",
    linkType: "Do-Follow",
    cost: "Free / $99 faster review",
    reviewTime: "Reviewed daily",
    bestFor: "Trending startups & daily newsletter distribution",
  },
  {
    name: "StartupBuffer",
    url: "https://startupbuffer.com",
    daEstimate: "DA 44",
    linkType: "Do-Follow",
    cost: "Free / $10 premium",
    reviewTime: "5–10 Days",
    bestFor: "Early stage startup discovery and social promotion",
  },
  {
    name: "Software Suggest",
    url: "https://www.softwaresuggest.com",
    daEstimate: "DA 64",
    linkType: "Do-Follow",
    cost: "Free basic",
    reviewTime: "3–7 Days",
    bestFor: "B2B SaaS software evaluation across global markets",
  },
  {
    name: "Trustpilot",
    url: "https://www.trustpilot.com",
    daEstimate: "DA 94",
    linkType: "No-Follow",
    cost: "Free profile",
    reviewTime: "Instant",
    bestFor: "Consumer trust signals and verified customer reviews",
  },
  {
    name: "F6S",
    url: "https://www.f6s.com",
    daEstimate: "DA 82",
    linkType: "Do-Follow",
    cost: "Free",
    reviewTime: "Instant",
    bestFor: "Startup accelerator applications, grants & founder networks",
  },
  {
    name: "CrazyAboutStartups",
    url: "https://crazyaboutstartups.com",
    daEstimate: "DA 38",
    linkType: "Do-Follow",
    cost: "Free",
    reviewTime: "2–4 Days",
    bestFor: "Entrepreneurial articles and innovative startup showcases",
  },
]

const DIRECTORY_TIERS = [
  {
    label: "Fast Indexing Catalogs",
    title: "LaunchNests, DevHunt & MicroLaunch",
    description:
      "Launch sites that keep a permanent page for each product. Check the link rule first: on DevHunt and MicroLaunch the Do-Follow link comes with a paid launch. On LaunchNests, you also gain two-way 'Built With' mapping linking your product to developer building blocks.",
    primaryValue:
      "A permanent product page, a launch window, and tech-stack discovery.",
  },
  {
    label: "Viral Launchboards",
    title: "Product Hunt & Uneed",
    description:
      "High-competition daily voting competitions designed for rapid viral visibility. While Product Hunt uses tracking redirects rather than direct Do-Follow links, a top finish can drive thousands of launch-day visitors and valuable secondary press coverage.",
    primaryValue:
      "Immediate launch-day traffic spike, investor eyes, and social proof badges.",
  },
  {
    label: "Enterprise Review Portals",
    title: "G2, Capterra & SourceForge",
    description:
      "Authoritative B2B review portals dominating commercial search queries. While they generally do not provide direct Do-Follow links on free tiers, having an active profile with customer reviews dramatically improves sales conversion rates for enterprise buyers.",
    primaryValue:
      "High-ticket buyer trust, brand validation, and third-party review widgets.",
  },
  {
    label: "Maker Communities",
    title: "BetaList & Indie Hackers",
    description:
      "Dedicated platforms for early beta testing, waiting lists, and founder collaboration. BetaList connects you with early adopters willing to tolerate unfinished UI in exchange for early access.",
    primaryValue:
      "Private beta testers, initial feedback loops, and founder community support.",
  },
]

const SUBMISSION_RULES = [
  {
    title: "Never Use the Exact Same Description Across All Directories",
    description:
      "Search engine crawlers easily detect boilerplate copy-pasted paragraphs across 30 domains. Write 3–4 unique variations emphasizing different aspects of your tool (e.g. one focused on developer speed, one on cost savings, one on key integrations).",
  },
  {
    title: "Tag Your Underlying Tech Stack Relational Graph",
    description:
      "Directories like LaunchNests connect software products to their underlying developer tools. Tagging your frameworks (Next.js, Tailwind, Supabase) unlocks extra internal links from high-authority ecosystem showcase pages.",
  },
  {
    title: "Always Use Clean Canonical Home URLs",
    description:
      "Ensure your destination link uses your exact canonical protocol without trailing slashes or unnecessary redirects. Avoid passing complex redirect chains through URL shorteners.",
  },
  {
    title: "Leverage Embed Badges for Reciprocal Authority",
    description:
      "Embedding verified directory badges in your footer or GitHub README signals mutual credibility to visitors and search crawlers. Many directories provide bonus placement or verified badges for makers who display the embed snippet.",
  },
  {
    title: "Avoid Low-Quality Automated Link Farm Blasters",
    description:
      "Beware of services claiming to 'Submit your site to 500 directories for $29'. Most blast your domain into dead, de-indexed WordPress directories that trigger Google spam penalties. Stick to curated, human-reviewed platforms with real traffic.",
  },
]

const DIRECTORY_COLUMNS = [
  "Directory",
  "Estimated DA",
  "Backlink Type",
  "Submission Cost",
  "Review Speed",
  "Best Suited For",
  "Action",
] as const

const SaasDirectoriesGuidePage = () => {
  const currentYear = new Date().getFullYear()

  const breadcrumbs = breadcrumbSchema([
    { name: "Home", url: SITE_CONFIG.url },
    {
      name: "Guides",
      url: `${SITE_CONFIG.url}/guides/free-saas-directories-for-backlinks-2026`,
    },
    {
      name: "Free SaaS Directories for Backlinks",
      url: `${SITE_CONFIG.url}/guides/free-saas-directories-for-backlinks-2026`,
    },
  ])

  const articleLd = {
    "@type": "Article",
    "@id": `${SITE_CONFIG.url}/guides/free-saas-directories-for-backlinks-2026#article`,
    headline: `${PAGE_TITLE} (${currentYear})`,
    description: PAGE_DESCRIPTION,
    datePublished: "2026-01-15T00:00:00Z",
    dateModified: "2026-12-22T00:00:00Z",
    author: {
      "@type": "Organization",
      name: SITE_CONFIG.name,
      url: SITE_CONFIG.url,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_CONFIG.name,
      url: SITE_CONFIG.url,
    },
  }

  const unifiedLd = buildEntityGraph([breadcrumbs, articleLd])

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
            { name: "Guides", href: ROUTES.GUIDES },
            { name: "Free SaaS Directories for Backlinks" },
          ]}
        />
        <PageHeader
          heading={PAGE_TITLE}
          description={
            <>
              Building a great software product is only 20% of the battle; 80%
              is distribution. For early-stage SaaS founders, submitting to
              high-quality software directories remains one of the most
              cost-effective ways to acquire initial root domain authority,
              indexable{" "}
              <Link
                href={ROUTES.GLOSSARY_TERM("dofollow-link")}
                className={inlineTextLink}
              >
                Do-Follow backlinks
              </Link>
              , and early qualified customer signups.
            </>
          }
          aiPrompt={AI_PROMPTS.guide(
            PAGE_TITLE,
            `${SITE_CONFIG.url}${ROUTES.GUIDE_SAAS_DIRECTORIES}`
          )}
          askAiLabel="ASK AI ABOUT THIS GUIDE"
          metrics={
            <>
              <CtaLinks
                primary={{
                  label: "Submit your SaaS for free",
                  href: ROUTES.SUBMIT_PRODUCT,
                }}
                secondary={{
                  label: "Browse SaaS directory",
                  href: ROUTES.SAAS_DIRECTORY,
                }}
              />
              <p className={pageHeaderMeta}>
                <span>12 min read</span>
                <span>Written by the {SITE_CONFIG.name} team</span>
                <span>20+ active directories evaluated</span>
                <Link href={ROUTES.DIRECTORIES} className={inlineTextLink}>
                  See measured link checks →
                </Link>
              </p>
            </>
          }
        />

        <PageSection
          id="directory-matrix"
          title={`Master Table: Top Vetted SaaS Directories for ${currentYear}`}
          description={
            <>
              Sorted by platform category, backlink equity, and submission
              review speed. For the link each launch directory actually gives
              today, see our{" "}
              <Link href={ROUTES.DIRECTORIES} className={inlineTextLink}>
                launch directory database
              </Link>
              , which re-checks a real listing every week.
            </>
          }
          flush
        >
          <DashedTable
            columns={DIRECTORY_COLUMNS}
            rows={DIRECTORIES.map((directory) => [
              directory.highlight
                ? `${directory.name} (top pick)`
                : directory.name,
              directory.daEstimate,
              <span
                key="link"
                className={cn(
                  directory.linkType.includes("Do-Follow") &&
                    "font-semibold text-indigo-600"
                )}
              >
                {directory.linkType}
              </span>,
              directory.cost,
              directory.reviewTime,
              directory.bestFor,
              directory.name === SITE_CONFIG.name ? (
                <Link
                  key="action"
                  href={ROUTES.SUBMIT_PRODUCT}
                  className={tableActionLink}
                >
                  Submit free →
                </Link>
              ) : (
                <a
                  key="action"
                  href={directory.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={tableActionLink}
                >
                  Visit ↗
                </a>
              ),
            ])}
            highlightRow={DIRECTORIES.findIndex(({ highlight }) => highlight)}
            wide
          />
        </PageSection>

        <PageSection
          id="directory-tiers"
          title="Understanding the 4 Types of Software Directories"
          description="Not all directories serve the same purpose. A balanced launch strategy combines fast-indexing modern catalogs, enterprise review sites, and community launch boards."
          flush
        >
          <div className={dashedRowGrid}>
            {DIRECTORY_TIERS.map((tier) => (
              <div key={tier.title} className={dashedRowCell}>
                <div className={cn(pageRow, "h-full")}>
                  <span className={monoLabel}>{tier.label}</span>
                  <h3 className={pageRowTitle}>{tier.title}</h3>
                  <p className={pageRowText}>{tier.description}</p>
                  <p className={pageRowText}>
                    <strong className="font-semibold text-slate-900">
                      Primary Value:
                    </strong>{" "}
                    {tier.primaryValue}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </PageSection>

        <PageSection
          id="guidelines"
          title="The 5 Golden Rules of Directory Link Building"
          description="Submitting to directories can either supercharge your Google rankings or trigger algorithmic spam filters if done carelessly."
          flush
        >
          {SUBMISSION_RULES.map((rule) => (
            <div key={rule.title} className={pageRow}>
              <h3 className={pageRowTitle}>{rule.title}</h3>
              <p className={pageRowText}>{rule.description}</p>
            </div>
          ))}
        </PageSection>

        <RelatedGuides currentPath={ROUTES.GUIDE_SAAS_DIRECTORIES} />

        <PageSection
          title={`Start With The Highest ROI Directory: ${SITE_CONFIG.name}`}
          description="Get your SaaS or developer tool indexed with permanent Do-Follow backlink equity and 12–24h review turnaround. Free submissions welcome."
        >
          <CtaLinks
            primary={{
              label: "Submit your SaaS product",
              href: ROUTES.SUBMIT_PRODUCT,
            }}
            secondary={{
              label: "Browse SaaS directory",
              href: ROUTES.SAAS_DIRECTORY,
            }}
          />
        </PageSection>
      </div>
    </>
  )
}

export default SaasDirectoriesGuidePage
