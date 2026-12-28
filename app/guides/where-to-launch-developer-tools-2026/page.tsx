import type { Metadata } from "next"
import Link from "next/link"
import { DirectoryLink } from "@/components/directories/directory-link"
import { MeasuredLink } from "@/components/directories/measured-link"
import { CategoryFaqSection } from "@/components/shared/category-faqs"
import { CtaLinks } from "@/components/shared/cta-links"
import { DashedTable } from "@/components/shared/dashed-table"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { PageHeader } from "@/components/shared/page-header"
import { PageSection } from "@/components/shared/page-section"
import { RelatedGuides } from "@/components/shared/related-guides"
import { AI_PROMPTS } from "@/lib/prompts"
import { cn } from "@/lib/utils"
import { PAID_WEEK_CHOICE } from "@/constants/plans"
import {
  DIRECTORY_COPY,
  DIRECTORY_FACTS_CHECKED_ON,
} from "@/constants/directories"
import { LAUNCH_DIRECTORIES } from "@/constants/launch-directories"
import { loadLatestDirectoryChecks } from "@/lib/directories/latest-checks"
import {
  breadcrumbSchema,
  buildEntityGraph,
  faqSchema,
  safeJsonLd,
} from "@/lib/seo/schema"
import {
  PREMIUM_PLUS_PRICE,
  PREMIUM_PRICE,
} from "@/constants/comparisons/launchnests"
import { SITE_CONFIG } from "@/constants/site"
import { ROUTES } from "@/constants/routes"
import { formatLongDate } from "@/utils/date"
import {
  summarizeDirectoryChecks,
  toPercent,
} from "@/utils/directories/summary"
import { buildSocialMetadata } from "@/utils/seo"
import {
  aboutSectionBlock,
  dashedRowCell,
  dashedRowGrid,
  inlineTextLink,
  monoLabel,
  pageHeaderMeta,
  pageRow,
  pageRowText,
  pageRowTitle,
  quickAnswerText,
  smallTextLink,
} from "@/utils/styles"

export const revalidate = 86400

const PAGE_PATH = ROUTES.GUIDE_LAUNCH_DEVTOOLS
const PAGE_URL = `${SITE_CONFIG.url}${PAGE_PATH}`
const UPDATED_ON = "2026-12-22"
const UPDATED_YEAR = UPDATED_ON.slice(0, 4)
const PAGE_HEADING = "Where to Launch and Submit a Developer Tool"
const PAGE_TITLE = `${PAGE_HEADING} (${UPDATED_YEAR})`
const PAGE_DESCRIPTION =
  "Where to launch and submit a developer tool: launch sites with prices, free options and links checked on real listings, plus Show HN and GitHub lists."

export const metadata: Metadata = {
  title: { absolute: PAGE_TITLE },
  description: PAGE_DESCRIPTION,
  keywords: [
    "where to launch developer tools",
    "submit developer tool",
    "where to submit a developer tool",
    "developer tool launch",
    "launching dev tools",
    "dev tool marketing",
    "developer product distribution",
    "where to promote open source",
    "developer tools directory",
    "show hn launch guide",
    "dev tool launch strategy 2026",
    "dofollow launch platforms",
    ...SITE_CONFIG.keywords,
  ],
  alternates: {
    canonical: PAGE_URL,
  },
  ...buildSocialMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    absoluteTitle: true,
    type: "article",
  }),
  robots: {
    index: true,
    follow: true,
  },
}

interface DevChannel {
  name: string
  category: string
  audienceSize: string
  conversionType: string
  bestFor: string
  effort: string
  recommendation: string
}

const DEV_CHANNELS: DevChannel[] = [
  {
    name: "LaunchNests Developer Catalog",
    category: "Developer Directory & Stacks",
    audienceSize: "High-Intent Engineers",
    conversionType: "Perpetual SEO & AI Ingestion",
    bestFor: "APIs, SDKs, Databases, Frameworks",
    effort: "Low (10 mins)",
    recommendation: "Essential (Permanent 'Built With' adoption proof)",
  },
  {
    name: "DevHunt",
    category: "Developer Launch Board",
    audienceSize: "Developer Community",
    conversionType: "Week-Long Launch",
    bestFor: "Open source CLI tools, dev utilities",
    effort: "Medium (free listing, or $49 launch week)",
    recommendation: "Highly Recommended for peer feedback",
  },
  {
    name: "Hacker News (Show HN)",
    category: "Technical Aggregator",
    audienceSize: "Engineers & Technical Founders",
    conversionType: "Viral Traffic & Code Reviews",
    bestFor: "Novel engineering, technical breakthroughs, OSS",
    effort: "High (strict formatting & active comments)",
    recommendation: "Highest impact if executed authentically",
  },
  {
    name: "GitHub Trending & Awesome Lists",
    category: "Open Source Repository",
    audienceSize: "Global Software Developers",
    conversionType: "GitHub Stars, Forks, Pull Requests",
    bestFor: "Libraries, SDKs, Starters, Frameworks",
    effort: "Medium (PR submission & curator review)",
    recommendation: "Compounding evergreen traffic for open source",
  },
  {
    name: "Reddit (r/webdev, r/programming)",
    category: "Developer Subreddits",
    audienceSize: "Targeted Communities",
    conversionType: "Direct Tester Feedback",
    bestFor: "Problem-solving utilities, architecture discussions",
    effort: "High (strict anti-self-promotion rules)",
    recommendation: "Focus on problem solved, never post marketing copy",
  },
  {
    name: "Model Context Protocol (MCP) & /llms.txt",
    category: "Autonomous AI Coding Agents",
    audienceSize: "Cursor, Claude, Copilot Users",
    conversionType: "Programmatic Tool Citations",
    bestFor: "APIs, Documentation, SDKs",
    effort: "Low (Standardized endpoints)",
    recommendation: "Crucial for modern developer discovery",
  },
]

const LAUNCH_PILLARS = [
  {
    subtitle: "Permanent Indexing",
    title: "LaunchNests 'Built With' Graph",
    description: `Engineers evaluate tooling based on real-world proof. Listing your dev tool on LaunchNests links your profile directly to software products using your SDK. Free listings earn a dofollow backlink while the LaunchNests badge is on your site; Premium (${PREMIUM_PRICE}) and Premium+ (${PREMIUM_PLUS_PRICE}) listings carry a permanent dofollow backlink.`,
    actionLabel: "Submit a Devtool to LaunchNests →",
    actionHref: ROUTES.SUBMIT_TOOL,
  },
  {
    subtitle: "Technical Community",
    title: "DevHunt Peer Review",
    description:
      "DevHunt is an open-source launch site for developer tools only. Listing a tool is free, and a launch week costs $49. Launches run for a whole week, and the weekly winners get a badge and a place in its newsletter.",
    actionLabel: "Compare LaunchNests vs DevHunt →",
    actionHref: ROUTES.DEVHUNT_ALTERNATIVE,
  },
  {
    subtitle: "Viral Engineering Spike",
    title: "Authentic Technical Show HN",
    description:
      "A Show HN post puts your tool in front of a technical audience that will try it and tell you what is wrong with it. Leave out marketing language. Focus on the architectural problem you solved, post your GitHub repository, and personally answer technical questions in the comments.",
    actionLabel: null,
    actionHref: null,
  },
  {
    subtitle: "AI Agent Discovery",
    title: "Model Context Protocol & /llms.txt",
    description:
      "Developers increasingly discover libraries through AI coding assistants like Cursor, Claude, and Copilot. Providing an MCP server and /llms.txt index makes it easier for them to read your docs when a developer asks which library to use.",
    actionLabel: null,
    actionHref: null,
  },
]

const LAUNCH_CHECKLIST = [
  {
    title: "A 3-Line Quickstart Code Sample",
    description:
      "Put an npm/pip install command and a 5-line working code snippet above the fold on your homepage. Never make developers read paragraphs before seeing code.",
  },
  {
    title: "Transparent Self-Serve Pricing",
    description:
      "Clearly disclose whether you are Open Source, Freemium, or Paid. Developers distrust 'Contact Sales' buttons for standard utilities and libraries.",
  },
  {
    title: "Interactive Playground or Sandbox",
    description:
      "Provide a web-based sandbox (StackBlitz, CodeSandbox, or live API console) so developers can test your API without registering an account or entering credentials.",
  },
  {
    title: "Embeddable GitHub README Badges",
    description:
      "Include directory and build badges on your GitHub repository to show potential contributors that the project is active. GitHub makes README links nofollow, so they bring visitors rather than link equity.",
  },
]

const DEV_TOOL_LAUNCH_FAQS = [
  {
    question: "Where can I submit a developer tool for free?",
    answer:
      "LaunchNests gives developer tools a free launch week and a permanent listing, with a dofollow link while its badge is on your site. DevHunt has a free listing with a nofollow link, but its launch weeks are paid. A Show HN post and a pull request to a relevant GitHub awesome list are also free. The table on this page shows the free option for every launch site we track.",
  },
  {
    question: "Where should I launch a developer tool?",
    answer: `Combine three channels in the same launch window: (1) a permanent developer catalog and launch platform such as LaunchNests (free in the next open week, or ${PREMIUM_PRICE} to pick ${PAID_WEEK_CHOICE}, with a permanent dofollow link) and DevHunt (free listing, or $49 for a launch week), (2) a technical Show HN post on Hacker News with a GitHub repo or live demo and zero marketing fluff, and (3) relevant GitHub Awesome lists plus an /llms.txt file so AI coding assistants can cite your docs.`,
  },
  {
    question: "Is DevHunt free?",
    answer:
      "Partly. According to DevHunt's FAQ, listing a tool is free and gives you a permanent page with a nofollow link. A launch week costs $49 once and includes a permanent dofollow link. Optional super boosts cost $69 to $199.",
  },
  {
    question: "Does Show HN help SEO?",
    answer:
      'Not directly: Hacker News applies rel="nofollow" to external links. It can help indirectly, when people who found your tool there write about it, add it to GitHub Awesome lists, or search for it by name.',
  },
  {
    question:
      "How is launching a developer tool different from launching consumer SaaS?",
    answer:
      "Developers reject marketing hype and gated demos. They expect a 3-line quickstart code sample above the fold, transparent self-serve pricing, a live sandbox or repo to inspect, and proof of production adoption.",
  },
  {
    question:
      "Why do MCP servers and /llms.txt matter for developer tool launches?",
    answer:
      "Developers increasingly ask AI coding assistants like Cursor, Claude, and Copilot which library or API to use. Exposing structured documentation via /llms.txt and an MCP server makes it easier for coding agents to cite your tool accurately.",
  },
  {
    question: "Do GitHub README badges pass SEO backlink equity?",
    answer:
      'GitHub adds rel="nofollow" to links inside README files, so README badges drive referral clicks and social proof rather than direct link equity. Put directory badges on your own website if you are unlocking a badge-based dofollow link.',
  },
] as const

const CHANNEL_COLUMNS = [
  "Channel",
  "Category",
  "Audience Fit",
  "Traffic Type",
  "Best Suited For",
  "Effort",
  "Rating",
] as const

const PLATFORM_COLUMNS = [
  "Platform",
  "Free Option",
  "Paid Option",
  "Measured Link",
] as const

const WhereToLaunchDevtoolsGuidePage = async () => {
  const checks = await loadLatestDirectoryChecks()
  const summary = summarizeDirectoryChecks(LAUNCH_DIRECTORIES, checks)
  const measured = summary.dofollow + summary.nofollow
  const dofollowShare = toPercent(summary.dofollow, measured)
  const checkedDateLabel = summary.lastCheckedAt
    ? formatLongDate(summary.lastCheckedAt.toISOString())
    : formatLongDate(DIRECTORY_FACTS_CHECKED_ON)

  const breadcrumbs = breadcrumbSchema([
    { name: "Home", url: SITE_CONFIG.url },
    {
      name: "Guides",
      url: `${SITE_CONFIG.url}${ROUTES.GUIDES}`,
    },
    {
      name: "Where to Launch Developer Tools",
      url: PAGE_URL,
    },
  ])

  const articleLd = {
    "@type": "Article",
    "@id": `${PAGE_URL}#article`,
    headline: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    datePublished: "2026-02-01T00:00:00Z",
    dateModified: `${UPDATED_ON}T00:00:00Z`,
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

  const faqLd = faqSchema(DEV_TOOL_LAUNCH_FAQS, `${PAGE_URL}#faq`)

  const unifiedLd = buildEntityGraph([breadcrumbs, articleLd, faqLd])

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
            { name: "Where to Launch Developer Tools" },
          ]}
        />
        <PageHeader
          heading={PAGE_HEADING}
          description="Marketing to developers requires an entirely different strategy than marketing consumer SaaS. Developers despise corporate hype, marketing buzzwords, and gated sales demos. They want clean documentation, immediate code samples, transparent pricing, and proof of real-world production adoption."
          aiPrompt={AI_PROMPTS.guide(PAGE_TITLE, PAGE_URL)}
          askAiLabel="ASK AI ABOUT THIS GUIDE"
          metrics={
            <>
              <CtaLinks
                primary={{
                  label: "Submit your dev tool for free",
                  href: ROUTES.SUBMIT_TOOL,
                }}
                secondary={{
                  label: "Explore developer tools",
                  href: ROUTES.TOOLS,
                }}
              />
              <p className={pageHeaderMeta}>
                <span>14 min read</span>
                <span>Link data checked {checkedDateLabel}</span>
                <span>Updated {formatLongDate(UPDATED_ON)}</span>
              </p>
            </>
          }
        />

        <section className={aboutSectionBlock}>
          <span className={monoLabel}>Short answer</span>
          <p className={quickAnswerText}>
            Submit it to LaunchNests for a free launch week, add a free listing
            on DevHunt (a launch week there costs $49), and post a Show HN once
            people can try it. If it is open source, also send a pull request to
            the GitHub awesome lists that cover your category.
          </p>
        </section>

        <PageSection
          id="channel-matrix"
          title="Developer Distribution Channels Ranked by Impact"
          description="Comparative analysis of primary developer launchpads, technical communities, and programmatic indexing engines."
          flush
        >
          <DashedTable
            columns={CHANNEL_COLUMNS}
            rows={DEV_CHANNELS.map((channel) => [
              channel.name,
              channel.category,
              channel.audienceSize,
              channel.conversionType,
              channel.bestFor,
              channel.effort,
              channel.recommendation.split("(")[0].trim(),
            ])}
            highlightRow={DEV_CHANNELS.findIndex(({ name }) =>
              name.includes(SITE_CONFIG.name)
            )}
            wide
          />
        </PageSection>

        <PageSection
          id="dofollow-platforms"
          title={`Which Platforms Give a Dofollow Link (Checked ${checkedDateLabel})`}
          description={
            <>
              {measured > 0
                ? `${summary.dofollow} of ${measured} measured launch platforms and directories (${summary.total} tracked, ${dofollowShare}%) gave a real listing a dofollow link in our latest weekly check.`
                : `Weekly check of ${summary.total} launch platforms and directories.`}{" "}
              Compare with the{" "}
              <Link
                href={ROUTES.DIRECTORIES_LINK_CHECK_REPORT}
                className={inlineTextLink}
              >
                full link check report →
              </Link>
              ,{" "}
              <Link
                href={ROUTES.DIRECTORIES_DOFOLLOW}
                className={inlineTextLink}
              >
                all dofollow directories
              </Link>
              , or{" "}
              <Link
                href={ROUTES.DIRECTORIES_FREE_DOFOLLOW}
                className={inlineTextLink}
              >
                free dofollow options
              </Link>
              .
            </>
          }
          flush
        >
          <DashedTable
            columns={PLATFORM_COLUMNS}
            rows={LAUNCH_DIRECTORIES.map((directory) => [
              <DirectoryLink key="name" directory={directory} />,
              directory.freeOption ?? DIRECTORY_COPY.NOT_STATED,
              directory.paidOptions ?? DIRECTORY_COPY.NOT_STATED,
              <MeasuredLink
                key="link"
                directory={directory}
                check={checks.get(directory.slug)}
              />,
            ])}
            highlightRow={LAUNCH_DIRECTORIES.findIndex(
              ({ isOwnSite }) => isOwnSite
            )}
          />
        </PageSection>

        <PageSection
          id="launch-pillars"
          title="The 4 Pillars of a High-Impact Developer Tool Launch"
          description="Successful devtool founders execute launches across four distinct timeframes: permanent canonical indexing, community launch day, viral developer feedback, and AI agent integration."
          flush
        >
          <div className={dashedRowGrid}>
            {LAUNCH_PILLARS.map((pillar) => (
              <div key={pillar.title} className={dashedRowCell}>
                <div className={cn(pageRow, "h-full")}>
                  <span className={monoLabel}>{pillar.subtitle}</span>
                  <h3 className={pageRowTitle}>{pillar.title}</h3>
                  <p className={pageRowText}>{pillar.description}</p>
                  {pillar.actionLabel && pillar.actionHref && (
                    <Link href={pillar.actionHref} className={smallTextLink}>
                      {pillar.actionLabel}
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </PageSection>

        <PageSection
          id="checklist"
          title="What to Prepare Before Launching a Developer Tool"
          description="Key operational and technical checkpoints to complete before submitting your project to public developer channels."
          flush
        >
          {LAUNCH_CHECKLIST.map((item) => (
            <div key={item.title} className={pageRow}>
              <h3 className={pageRowTitle}>{item.title}</h3>
              <p className={pageRowText}>{item.description}</p>
            </div>
          ))}
        </PageSection>

        <div id="faqs">
          <CategoryFaqSection
            title="Frequently Asked Questions"
            description="Direct answers on choosing launch platforms, DevHunt pricing, and how Show HN impacts search visibility."
            faqs={[...DEV_TOOL_LAUNCH_FAQS]}
          />
        </div>

        <RelatedGuides currentPath={PAGE_PATH} />

        <PageSection
          title={`Ready to Launch Your Developer Tool on ${SITE_CONFIG.name}?`}
          description={`Get a permanent listing, connect to the products built with your tool, and earn a dofollow link with the ${SITE_CONFIG.name} badge or a ${PREMIUM_PRICE} one-time Premium launch.`}
        >
          <CtaLinks
            primary={{
              label: "Submit your developer tool",
              href: ROUTES.SUBMIT_TOOL,
            }}
            secondary={{
              label: "Explore developer tools",
              href: ROUTES.TOOLS,
            }}
          />
        </PageSection>
      </div>
    </>
  )
}

export default WhereToLaunchDevtoolsGuidePage
