import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CheckOutcomeBadge } from "@/components/directories/check-outcome-badge"
import { FramedGrid } from "@/components/shared/framed-grid"
import { ReadyToShowcaseCta } from "@/components/shared/ready-to-showcase-cta"
import { RelatedResources } from "@/components/shared/related-resources"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table"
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
  comparisonPageContainer,
  comparisonHeroWrapper,
  comparisonCategoryPill,
  comparisonH1,
  comparisonLeadParagraph,
  comparisonTrustBar,
  comparisonSectionTitle,
  comparisonSectionSubtitle,
  comparisonTableCard,
  dashedFrame,
  dashedFrameRow,
  dashedGrid2,
  dashedGridCell,
  inlineTextLink,
  monoLabel,
  quickAnswerBlock,
  quickAnswerText,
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
    pillarNumber: "01",
    subtitle: "Permanent Indexing",
    title: "LaunchNests 'Built With' Graph",
    description:
      `Engineers evaluate tooling based on real-world proof. Listing your dev tool on LaunchNests links your profile directly to software products using your SDK. Free listings earn a dofollow backlink while the LaunchNests badge is on your site; Premium (${PREMIUM_PRICE}) and Premium+ (${PREMIUM_PLUS_PRICE}) listings carry a permanent dofollow backlink.`,
    actionLabel: "Submit a Devtool to LaunchNests →",
    actionHref: ROUTES.SUBMIT_TOOL,
  },
  {
    pillarNumber: "02",
    subtitle: "Technical Community",
    title: "DevHunt Peer Review",
    description:
      "DevHunt is an open-source launch site for developer tools only. Listing a tool is free, and a launch week costs $49. Launches run for a whole week, and the weekly winners get a badge and a place in its newsletter.",
    actionLabel: "Compare LaunchNests vs DevHunt →",
    actionHref: ROUTES.DEVHUNT_ALTERNATIVE,
  },
  {
    pillarNumber: "03",
    subtitle: "Viral Engineering Spike",
    title: "Authentic Technical Show HN",
    description:
      "A Show HN post puts your tool in front of a technical audience that will try it and tell you what is wrong with it. Leave out marketing language. Focus on the architectural problem you solved, post your GitHub repository, and personally answer technical questions in the comments.",
    actionLabel: null,
    actionHref: null,
  },
  {
    pillarNumber: "04",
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
    step: "01",
    title: "A 3-Line Quickstart Code Sample",
    description:
      "Put an npm/pip install command and a 5-line working code snippet above the fold on your homepage. Never make developers read paragraphs before seeing code.",
  },
  {
    step: "02",
    title: "Transparent Self-Serve Pricing",
    description:
      "Clearly disclose whether you are Open Source, Freemium, or Paid. Developers distrust 'Contact Sales' buttons for standard utilities and libraries.",
  },
  {
    step: "03",
    title: "Interactive Playground or Sandbox",
    description:
      "Provide a web-based sandbox (StackBlitz, CodeSandbox, or live API console) so developers can test your API without registering an account or entering credentials.",
  },
  {
    step: "04",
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
    answer:
      `Combine three channels in the same launch window: (1) a permanent developer catalog and launch platform such as LaunchNests (free in the next open week, or ${PREMIUM_PRICE} to pick ${PAID_WEEK_CHOICE}, with a permanent dofollow link) and DevHunt (free listing, or $49 for a launch week), (2) a technical Show HN post on Hacker News with a GitHub repo or live demo and zero marketing fluff, and (3) relevant GitHub Awesome lists plus an /llms.txt file so AI coding assistants can cite your docs.`,
  },
  {
    question: "Is DevHunt free?",
    answer:
      "Partly. According to DevHunt's FAQ, listing a tool is free and gives you a permanent page with a nofollow link. A launch week costs $49 once and includes a permanent dofollow link. Optional super boosts cost $69 to $199.",
  },
  {
    question: "Does Show HN help SEO?",
    answer:
      "Not directly: Hacker News applies rel=\"nofollow\" to external links. It can help indirectly, when people who found your tool there write about it, add it to GitHub Awesome lists, or search for it by name.",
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
      "GitHub adds rel=\"nofollow\" to links inside README files, so README badges drive referral clicks and social proof rather than direct link equity. Put directory badges on your own website if you are unlocking a badge-based dofollow link.",
  },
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

      <div className="flex w-full flex-col overflow-x-clip bg-white">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="border-b border-dashed border-border bg-slate-50/50 px-4 py-3 text-xs font-medium text-slate-500 sm:px-6 md:px-8"
        >
          <div className="mx-auto flex max-w-6xl min-w-0 items-center gap-2">
            <Link
              href={ROUTES.HOME}
              className="flex shrink-0 items-center gap-1 transition-colors hover:text-slate-900"
            >
              <ArrowLeft className="size-3 shrink-0" />
              Home
            </Link>
            <ChevronRight
              className="size-3 shrink-0 text-slate-400"
              aria-hidden="true"
            />
            <Link
              href={ROUTES.GUIDES}
              className="transition-colors hover:text-slate-900"
            >
              Guides
            </Link>
            <ChevronRight
              className="size-3 shrink-0 text-slate-400"
              aria-hidden="true"
            />
            <span
              className="truncate font-semibold text-slate-900"
              aria-current="page"
            >
              Where to Launch Developer Tools
            </span>
          </div>
        </nav>

        {/* Main Content Area */}
        <div className={comparisonPageContainer}>
          {/* Hero Section */}
          <header className={comparisonHeroWrapper}>
            <div className={comparisonCategoryPill}>
              <span>Developer Distribution · {UPDATED_YEAR}</span>
            </div>

            <h1 className={comparisonH1}>{PAGE_HEADING}</h1>

            <div className={quickAnswerBlock}>
              <span className={monoLabel}>Short answer</span>
              <p className={quickAnswerText}>
                Submit it to LaunchNests for a free launch week, add a free
                listing on DevHunt (a launch week there costs $49), and post a
                Show HN once people can try it. If it is open source, also send
                a pull request to the GitHub awesome lists that cover your
                category.
              </p>
            </div>

            <p className={comparisonLeadParagraph}>
              Marketing to developers requires an entirely different strategy
              than marketing consumer SaaS. Developers despise corporate hype,
              marketing buzzwords, and gated sales demos. They want clean
              documentation, immediate code samples, transparent pricing, and
              proof of real-world production adoption.
            </p>

            <div className="mt-2 flex w-full flex-wrap items-center justify-center gap-3">
              <Button
                size="default"
                nativeButton={false}
                render={<Link href={ROUTES.SUBMIT_TOOL} />}
                className="w-full text-xs font-semibold sm:w-auto"
              >
                Submit Your Dev Tool — Free
              </Button>
              <Button
                variant="outline"
                size="default"
                nativeButton={false}
                render={<Link href={ROUTES.TOOLS} />}
                className="w-full text-xs font-semibold text-slate-700 sm:w-auto"
              >
                Explore Developer Tools
              </Button>
            </div>

            <div className={comparisonTrustBar}>
              <span>14 min read</span>
              <span>·</span>
              <span>Link data checked {checkedDateLabel}</span>
              <span>·</span>
              <span>Updated {formatLongDate(UPDATED_ON)}</span>
            </div>
          </header>

          {/* Master Channel Matrix */}
          <section id="channel-matrix" className="flex flex-col gap-4">
            <div>
              <h2 className={comparisonSectionTitle}>
                Developer Distribution Channels Ranked by Impact
              </h2>
              <p className={comparisonSectionSubtitle}>
                Comparative analysis of primary developer launchpads, technical
                communities, and programmatic indexing engines.
              </p>
            </div>

            <div className={comparisonTableCard}>
              <Table
                containerClassName="overflow-x-auto"
                className="w-full text-left text-xs"
              >
                <TableHeader className="border-b border-dashed border-border bg-slate-50/80">
                  <TableRow className="border-b border-dashed border-border">
                    <TableHead className="px-4 py-3.5 font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                      Channel
                    </TableHead>
                    <TableHead className="px-4 py-3.5 font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                      Category
                    </TableHead>
                    <TableHead className="px-4 py-3.5 font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                      Audience Fit
                    </TableHead>
                    <TableHead className="px-4 py-3.5 font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                      Traffic Type
                    </TableHead>
                    <TableHead className="px-4 py-3.5 font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                      Best Suited For
                    </TableHead>
                    <TableHead className="px-4 py-3.5 font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                      Effort
                    </TableHead>
                    <TableHead className="px-4 py-3.5 text-right font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                      Rating
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-dashed divide-border text-slate-600">
                  {DEV_CHANNELS.map((ch) => (
                    <TableRow
                      key={ch.name}
                      className={
                        ch.name.includes("LaunchNests")
                          ? "border-b border-dashed border-border bg-indigo-50/20 font-medium"
                          : "border-b border-dashed border-border hover:bg-slate-50/50"
                      }
                    >
                      <TableCell className="px-4 py-3.5 font-semibold text-slate-900">
                        {ch.name}
                      </TableCell>
                      <TableCell className="px-4 py-3.5 font-mono text-xs text-slate-600">
                        {ch.category}
                      </TableCell>
                      <TableCell className="px-4 py-3.5 text-xs text-slate-600">
                        {ch.audienceSize}
                      </TableCell>
                      <TableCell className="px-4 py-3.5 font-medium text-slate-800">
                        {ch.conversionType}
                      </TableCell>
                      <TableCell className="px-4 py-3.5 text-xs text-slate-600">
                        {ch.bestFor}
                      </TableCell>
                      <TableCell className="px-4 py-3.5 text-xs text-slate-600">
                        {ch.effort}
                      </TableCell>
                      <TableCell className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-indigo-600">
                        {ch.recommendation.split("(")[0].trim()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>

          {/* Which platforms give a dofollow link */}
          <section id="dofollow-platforms" className="flex flex-col gap-4">
            <div>
              <h2 className={comparisonSectionTitle}>
                Which Platforms Give a Dofollow Link (Checked {checkedDateLabel})
              </h2>
              <p className={comparisonSectionSubtitle}>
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
              </p>
            </div>

            <div className={comparisonTableCard}>
              <Table
                containerClassName="overflow-x-auto"
                className="w-full text-left text-xs"
              >
                <TableHeader className="border-b border-dashed border-border bg-slate-50/80">
                  <TableRow className="border-b border-dashed border-border">
                    <TableHead className="px-4 py-3.5 font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                      Platform
                    </TableHead>
                    <TableHead className="px-4 py-3.5 font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                      Free Option
                    </TableHead>
                    <TableHead className="px-4 py-3.5 font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                      Paid Option
                    </TableHead>
                    <TableHead className="px-4 py-3.5 text-right font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                      Measured Link
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-dashed divide-border text-slate-600">
                  {LAUNCH_DIRECTORIES.map((dir) => (
                    <TableRow
                      key={dir.slug}
                      className={
                        dir.isOwnSite
                          ? "border-b border-dashed border-border bg-indigo-50/20 font-medium"
                          : "border-b border-dashed border-border hover:bg-slate-50/50"
                      }
                    >
                      <TableCell className="min-w-36 px-4 py-3.5 align-top font-semibold text-slate-900">
                        <Link
                          href={ROUTES.DIRECTORY(dir.slug)}
                          className="hover:text-indigo-600 hover:underline"
                        >
                          {dir.name}
                        </Link>
                      </TableCell>
                      <TableCell className="min-w-48 px-4 py-3.5 align-top whitespace-normal text-xs text-slate-600">
                        {dir.freeOption ?? DIRECTORY_COPY.NOT_STATED}
                      </TableCell>
                      <TableCell className="min-w-48 px-4 py-3.5 align-top whitespace-normal text-xs text-slate-600">
                        {dir.paidOptions ?? DIRECTORY_COPY.NOT_STATED}
                      </TableCell>
                      <TableCell className="px-4 py-3.5 text-right align-top">
                        <div className="flex justify-end">
                          {dir.sample ? (
                            <CheckOutcomeBadge check={checks.get(dir.slug)} />
                          ) : (
                            <span className="text-slate-500">
                              {DIRECTORY_COPY.NOT_MEASURED}
                            </span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </section>

          {/* 4 Pillars of a High-Impact Launch */}
          <section id="launch-pillars" className="flex flex-col gap-4">
            <div>
              <h2 className={comparisonSectionTitle}>
                The 4 Pillars of a High-Impact Developer Tool Launch
              </h2>
              <p className={comparisonSectionSubtitle}>
                Successful devtool founders execute launches across four
                distinct timeframes: permanent canonical indexing, community
                launch day, viral developer feedback, and AI agent integration.
              </p>
            </div>

            <FramedGrid className={dashedGrid2}>
              {LAUNCH_PILLARS.map((pillar, idx) => (
                <div
                  key={pillar.pillarNumber}
                  className={`${dashedGridCell} justify-between ${
                    idx < 2 ? "md:border-b md:border-dashed md:border-border" : ""
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between border-b border-dashed border-border pb-3">
                      <span className="font-mono text-xs font-bold tracking-wider text-indigo-600 uppercase">
                        Pillar {pillar.pillarNumber}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 uppercase">
                        {pillar.subtitle}
                      </span>
                    </div>

                    <h3 className="mt-3 text-base font-bold text-slate-900">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                      {pillar.description}
                    </p>
                  </div>

                  {pillar.actionLabel && pillar.actionHref && (
                    <div className="mt-4 border-t border-dashed border-slate-100 pt-3">
                      <Link
                        href={pillar.actionHref}
                        className="font-mono text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                      >
                        {pillar.actionLabel}
                      </Link>
                    </div>
                  )}
                </div>
              ))}
            </FramedGrid>
          </section>

          {/* Execution Checklist */}
          <section id="checklist" className="flex flex-col gap-4">
            <div>
              <h2 className={comparisonSectionTitle}>
                What to Prepare Before Launching a Developer Tool
              </h2>
              <p className={comparisonSectionSubtitle}>
                Key operational and technical checkpoints to complete before
                submitting your project to public developer channels.
              </p>
            </div>

            <div className={dashedFrame}>
              {LAUNCH_CHECKLIST.map((item) => (
                <div
                  key={item.step}
                  className={`${dashedFrameRow} transition-colors hover:bg-slate-50/20`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-indigo-600 uppercase">
                      Check {item.step}
                    </span>
                    <span className="text-slate-300">·</span>
                    <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                      {item.title}
                    </h3>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Frequently Asked Questions */}
          <section id="faqs" className="flex flex-col gap-4">
            <div>
              <h2 className={comparisonSectionTitle}>
                Frequently Asked Questions
              </h2>
              <p className={comparisonSectionSubtitle}>
                Direct answers on choosing launch platforms, DevHunt pricing, and
                how Show HN impacts search visibility.
              </p>
            </div>

            <div className={dashedFrame}>
              {DEV_TOOL_LAUNCH_FAQS.map((faq) => (
                <div key={faq.question} className={dashedFrameRow}>
                  <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                    {faq.question}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Closing Call to Action */}
          <RelatedResources currentPath={PAGE_PATH} />

          <ReadyToShowcaseCta
            title={`Ready to Launch Your Developer Tool on ${SITE_CONFIG.name}?`}
            description={`Get a permanent listing, connect to the products built with your tool, and earn a dofollow link with the LaunchNests badge or a ${PREMIUM_PRICE} one-time Premium launch.`}
            primaryActionLabel="Submit Your Developer Tool"
            primaryActionHref={ROUTES.SUBMIT_TOOL}
            secondaryActionLabel="Explore Developer Tools"
            secondaryActionHref={ROUTES.TOOLS}
          />
        </div>
      </div>
    </>
  )
}

export default WhereToLaunchDevtoolsGuidePage
