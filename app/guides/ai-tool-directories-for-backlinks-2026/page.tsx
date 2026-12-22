import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { FramedGrid } from "@/components/shared/framed-grid"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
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
import {
  breadcrumbSchema,
  buildEntityGraph,
  faqSchema,
  safeJsonLd,
} from "@/lib/seo/schema"
import { PLANS, TIER } from "@/constants/plans"
import { SITE_CONFIG } from "@/constants/site"
import { ROUTES } from "@/constants/routes"
import { NOFOLLOW_LINK_REL } from "@/utils/urls"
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
} from "@/utils/styles"

export const revalidate = 86400

const PREMIUM_PLAN = PLANS[TIER.PREMIUM]
const PAGE_PATH = ROUTES.GUIDE_AI_DIRECTORIES
const PAGE_URL = `${SITE_CONFIG.url}${PAGE_PATH}`
const PAGE_TITLE =
  "AI Tool Directories for Backlinks (2026): Official Pricing & Verified Link Types"
const PAGE_DESCRIPTION =
  "14 established AI tool directories sorted from highest to lowest estimated DR, with submission pricing, review times, and HTML rel link types verified on official pages."

export const metadata: Metadata = {
  title: { absolute: PAGE_TITLE },
  description: PAGE_DESCRIPTION,
  keywords: [
    "ai tool directories for backlinks",
    "ai tool directories 2026",
    "dofollow ai directories",
    "submit ai tool for backlinks",
    "ai directory list high dr",
    "where to submit ai tool",
  ],
  alternates: {
    canonical: PAGE_URL,
  },
  ...buildSocialMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    absoluteTitle: true,
  }),
  robots: {
    index: true,
    follow: true,
  },
}

interface AiDirectoryEntry {
  name: string
  url: string
  verifiedPages: string
  estDr: string
  drSortValue: number
  linkType: string
  isDofollow: boolean
  freeOption: string
  paidOptions: string
  reviewTime: string
  officialScale: string
}

// Sorted highest -> lowest by third-party Ahrefs DR estimate; every pricing, turnaround,
// scale metric, and HTML link attribute was verified on live 200 OK official pages (Dec 2026).
const AI_DIRECTORIES: readonly AiDirectoryEntry[] = [
  {
    name: "Twelve Tools",
    url: "https://twelve.tools/pricing",
    verifiedPages: "twelve.tools/pricing & /qwen-image-org",
    estDr: "~81–84",
    drSortValue: 82.5,
    linkType: "Dofollow (Direct, rel='noopener')",
    isDofollow: true,
    freeOption: "Free ($0 forever); homepage/footer backlink required (1 dofollow link)",
    paidOptions: "Pro $36 one-time (3 permanent dofollow links, no backlink)",
    reviewTime: "Free ≤ 72h; Pro ≤ 24h",
    officialScale: "1,470 AI tools listed",
  },
  {
    name: "Dang.ai",
    url: "https://dang.ai/pricing",
    verifiedPages: "dang.ai/pricing & /tool/image-generation-ai-model-midjourney",
    estDr: "~74–83",
    drSortValue: 78.5,
    linkType: "Dofollow (via 302 redirect, no nofollow)",
    isDofollow: true,
    freeOption: "Free; crawlable backlink to dang.ai required (1 category)",
    paidOptions: "Basic $49 one-time; Pro $30 setup + $19/mo",
    reviewTime: "Free up to 4 weeks; Basic ~4 days",
    officialScale: "590K+ monthly visitors, 7,000+ tools",
  },
  {
    name: "ToolPilot",
    url: "https://toolpilot.ai/pages/submit-your-ai-tool",
    verifiedPages: "toolpilot.ai/pages/submit-your-ai-tool & /products/akool",
    estDr: "~78–79",
    drSortValue: 78.5,
    linkType: "Dofollow (Direct, no nofollow)",
    isDofollow: true,
    freeOption: "Free with mandatory badge/backlink on your site",
    paidOptions: "Paid tiers rendered client-side",
    reviewTime: "Not stated",
    officialScale: "1,889 reviews on homepage",
  },
  {
    name: "Futurepedia",
    url: "https://www.futurepedia.io",
    verifiedPages: "futurepedia.io & /tool/elevenlabs",
    estDr: "~72–73",
    drSortValue: 72.5,
    linkType: "Dofollow (Direct, rel='noopener noreferrer')",
    isDofollow: true,
    freeOption: "Editorial curation (no public submit page)",
    paidOptions: "Not published",
    reviewTime: "Not stated",
    officialScale: "Curated category directory",
  },
  {
    name: "AI Agents Directory",
    url: "https://aiagentsdirectory.com/sponsor",
    verifiedPages: "aiagentsdirectory.com/sponsor & /agent/kurodyne-catalog",
    estDr: "~65 (claims DR75+)",
    drSortValue: 65,
    linkType: "Dofollow (Direct) on paid; free is stated nofollow",
    isDofollow: true,
    freeOption: "Free ($0) with badge + backlink (nofollow)",
    paidOptions: "Fast Track $19 (nofollow); Starter $49 / Growth $149 / Partner $999 (dofollow)",
    reviewTime: "Paid skips review queue",
    officialScale: "50K+ monthly users, 23K+ newsletter readers",
  },
  {
    name: "The Rundown AI (Supertools)",
    url: "https://www.therundown.ai/submit",
    verifiedPages: "therundown.ai/submit & /tools/flux-3-1-image",
    estDr: "~58–72",
    drSortValue: 65,
    linkType: "Dofollow (Direct, rel='noopener noreferrer')",
    isDofollow: true,
    freeOption: "Free submission form / support@therundown.ai",
    paidOptions: "Newsletter sponsorship via /advertise-with-us",
    reviewTime: "Not stated",
    officialScale: "3,500,000+ newsletter readers",
  },
  {
    name: "FutureTools",
    url: "https://www.futuretools.io/submit-a-tool",
    verifiedPages: "futuretools.io/submit-a-tool, /tools/ankon-ai-kos341 & robots.txt",
    estDr: "~60–70",
    drSortValue: 65,
    linkType: "302 /go/ redirect (no nofollow, but /go/ Disallowed in robots.txt)",
    isDofollow: false,
    freeOption: "Free curated form (FAQ: >75% not approved)",
    paidOptions: "No paid listing tier",
    reviewTime: "Not guaranteed (~1 week)",
    officialScale: "Matt Wolfe curated AI directory",
  },
  {
    name: "OpenTools",
    url: "https://opentools.ai/launch",
    verifiedPages: "opentools.ai/launch, /friends/launch-tool & /tools/gpt-stylist",
    estDr: "~59–68",
    drSortValue: 63.5,
    linkType: "Dofollow (Direct, rel='noopener noreferrer')",
    isDofollow: true,
    freeOption: "None (paid listing subscription required)",
    paidOptions: "Paid subscription; 14-Day AI Visibility Launch $199",
    reviewTime: "Not stated",
    officialScale: "240,000+ visits (Nov 2026), 2,500+ tools",
  },
  {
    name: "AI Tools Directory",
    url: "https://aitoolsdirectory.com/submit-tool",
    verifiedPages: "aitoolsdirectory.com/submit-tool, /ads & /tool/klap",
    estDr: "~51–61",
    drSortValue: 56,
    linkType: "Dofollow (Direct + 307 via link.aitoolsdirectory.com)",
    isDofollow: true,
    freeOption: "Free curated form (unique non-AI-written description)",
    paidOptions: "Fast Track $99 one-time; Top Row $299/30d; Featured $399–$499/30d",
    reviewTime: "Fast Track ≤ 3 days",
    officialScale: "779 tools listed",
  },
  {
    name: "AIxploria",
    url: "https://www.aixploria.com/en/featured-on-aixploria/",
    verifiedPages: "aixploria.com/en/featured-on-aixploria/ & /en/chatgpt/",
    estDr: "~55–57",
    drSortValue: 56,
    linkType: "Nofollow (rel='nofollow noopener' on /out/)",
    isDofollow: false,
    freeOption: "None on /en/add-ai/ (redirects to featured pricing)",
    paidOptions: "Fast Listing $79–$99; Verified $279–$299; Featured 3d $399–$499",
    reviewTime: "Client-side pricing table",
    officialScale: "Multi-language AI directory",
  },
  {
    name: "SaaS AI Tools",
    url: "https://saasaitools.com/get-featured/",
    verifiedPages: "saasaitools.com/join/, /get-featured/ & /listing/floor-plan-maker/",
    estDr: "~53–54",
    drSortValue: 53.5,
    linkType: "Nofollow (via /go/ redirect, rel='nofollow')",
    isDofollow: false,
    freeOption: "Free after newsletter/account signup",
    paidOptions: "Featured $67 one-time ($97 regular, 21-day top-12)",
    reviewTime: "Not stated",
    officialScale: "AI & SaaS product directory",
  },
  {
    name: "Insidr.ai",
    url: "https://www.insidr.ai/submit-tools/",
    verifiedPages: "insidr.ai/submit-tools/ & /ai-tools/",
    estDr: "~48",
    drSortValue: 48,
    linkType: "Nofollow + Sponsored (rel='sponsored nofollow noopener')",
    isDofollow: false,
    freeOption: "Free editorial submission form",
    paidOptions: "Inquiry-based sponsor spots (Top 5, Featured, Weekly email)",
    reviewTime: "Not stated",
    officialScale: "75,000+ email subscribers, 500+ tools",
  },
  {
    name: "FindMyAITool",
    url: "https://findmyaitool.com/submit-tool",
    verifiedPages: "findmyaitool.com/submit-tool & /tool/jungle-ai",
    estDr: "~36–37",
    drSortValue: 36.5,
    linkType: "Nofollow (Direct, rel='nofollow')",
    isDofollow: false,
    freeOption: "None (Basic or Standard plan required)",
    paidOptions: "Basic $79.99; Featured $99.99; Standard $149.99; Premium $499.99/mo",
    reviewTime: "Manual review",
    officialScale: "Up to 100,000 monthly visitors claimed",
  },
  {
    name: "AI Valley",
    url: "https://aivalley.ai/submit-tool/",
    verifiedPages: "aivalley.ai/submit-tool/ & /tables/",
    estDr: "~32–36",
    drSortValue: 34,
    linkType: "Dofollow (Direct, rel='noopener')",
    isDofollow: true,
    freeOption: "Free submission form",
    paidOptions: "None linked on /submit-tool/",
    reviewTime: "Not stated",
    officialScale: "1,780+ AI tools, 390+ prompts",
  },
]

const VERIFICATION_NOTES = [
  {
    title: "Official-site verification only",
    description:
      "Every price, turnaround, badge requirement, and HTML rel attribute above was read directly from live 200 OK official pages in December 2026. Sites blocked by Cloudflare challenges (Toolify.ai, TopAI.tools, Easy With AI, and There's An AI For That listing pages), returning 503 (TopApps.ai), or using external form-only flows without resolvable HTML listings (aitools.fyi) were excluded instead of guessed.",
  },
  {
    title: "How DR ordering works",
    description:
      "Directories rarely publish Ahrefs Domain Rating on their own sites (only AI Agents Directory states DR75+ on its sponsor page). The Est. DR column uses third-party reference estimates solely to order established directories from highest to lowest authority; all pricing and link-attribute cells come strictly from official sites.",
  },
  {
    title: "Watch for robots.txt and redirect caveats",
    description:
      "An HTML anchor without rel='nofollow' does not automatically pass link equity if the redirect path is disallowed. For example, FutureTools links via /go/<slug> without a nofollow attribute in HTML, but its robots.txt explicitly sets Disallow: /go/.",
  },
  {
    title: "Badge-based vs. paid dofollow",
    description:
      "Several free AI directories (Twelve Tools, Dang.ai, ToolPilot) require placing a reciprocal backlink or badge on your site in exchange for a free listing, while others (AI Agents Directory) keep free badge listings nofollow and reserve dofollow for paid tiers.",
  },
] as const

const FAQS = [
  {
    question: "Which AI tool directories actually give dofollow backlinks?",
    answer:
      "In our live December 2026 HTML checks, Twelve Tools, ToolPilot, Futurepedia, The Rundown AI (Supertools), OpenTools, AI Tools Directory, AI Valley, Dang.ai (via 302 redirect), and paid tiers on AI Agents Directory rendered outbound links without nofollow or sponsored attributes. By contrast, AIxploria, SaaS AI Tools, Insidr.ai, and FindMyAITool use rel='nofollow' or rel='sponsored'.",
  },
  {
    question: "Why were Toolify.ai, TopAI.tools, and TAAFT excluded from the table?",
    answer:
      "We only include directories whose official pricing/submission pages and live listing HTML could both be verified without anti-bot blocks. Toolify.ai, TopAI.tools, Easy With AI, and There's An AI For That individual tool pages returned 403 Cloudflare challenges during automated verification, so we excluded them rather than publishing unconfirmed link attributes.",
  },
  {
    question: "Are free AI tool directories worth submitting to if they are nofollow?",
    answer:
      "Yes, when they have real organic or newsletter traffic (such as FutureTools or Insidr.ai). Even nofollow directories drive referral users, brand searches, and AI crawler discovery, while verified dofollow directories like Twelve Tools, AI Tools Directory, AI Valley, and LaunchNests build direct domain authority.",
  },
] as const

const AiToolDirectoriesGuidePage = () => {
  const breadcrumbs = breadcrumbSchema([
    { name: "Home", url: SITE_CONFIG.url },
    { name: "Guides", url: `${SITE_CONFIG.url}${ROUTES.GUIDES}` },
    { name: "AI Tool Directories for Backlinks (2026)", url: PAGE_URL },
  ])

  const articleLd = {
    "@type": "Article",
    "@id": `${PAGE_URL}#article`,
    headline: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    datePublished: "2026-12-07T00:00:00Z",
    dateModified: "2026-12-07T00:00:00Z",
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

  const faqLd = faqSchema([...FAQS])
  const unifiedLd = buildEntityGraph([breadcrumbs, articleLd, faqLd])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(unifiedLd) }}
      />

      <PageBreadcrumb
        items={[
          { name: "Home", href: ROUTES.HOME },
          { name: "Guides", href: ROUTES.GUIDES },
          { name: "AI Tool Directories for Backlinks (2026)" },
        ]}
      />

      <div className={comparisonPageContainer}>
        <header className={comparisonHeroWrapper}>
          <div className={comparisonCategoryPill}>
            <span>AI directory backlink research · 2026</span>
          </div>

          <h1 className={comparisonH1}>
            AI Tool Directories for Backlinks in 2026 (Checked)
          </h1>

          <p className={comparisonLeadParagraph}>
            14 established AI tool directories sorted from highest to lowest
            estimated DR, with submission costs, review times, and HTML{" "}
            <code className="font-mono text-xs">rel</code> link attributes
            checked directly on live official pages—with zero unconfirmed
            entries.
          </p>

          <div className="mt-2 flex w-full flex-wrap items-center justify-center gap-3">
            <Button
              variant="default"
              size="default"
              nativeButton={false}
              render={<Link href={ROUTES.SUBMIT_TOOL} />}
              className="w-full text-xs font-semibold sm:w-auto"
            >
              Submit Your AI Tool Free →
            </Button>
            <Button
              variant="outline"
              size="default"
              nativeButton={false}
              render={<Link href={ROUTES.DIRECTORIES_FREE_DOFOLLOW} />}
              className="w-full text-xs font-semibold text-slate-700 sm:w-auto"
            >
              Free Dofollow Directories →
            </Button>
            <Button
              variant="outline"
              size="default"
              nativeButton={false}
              render={<Link href={ROUTES.DIRECTORIES_LINK_CHECK_REPORT} />}
              className="w-full text-xs font-semibold text-slate-700 sm:w-auto"
            >
              Weekly Link Check Report →
            </Button>
          </div>

          <div className={comparisonTrustBar}>
            <span>Official pages checked Dec 7, 2026</span>
            <span>·</span>
            <span>14 verified AI directories</span>
            <span>·</span>
            <span>Unconfirmed &amp; 403-blocked sites excluded</span>
          </div>
        </header>

        <section id="ai-directory-table" className="flex flex-col gap-4">
          <div>
            <h2 className={comparisonSectionTitle}>
              Verified AI tool directories (highest to lowest Est. DR)
            </h2>
            <p className={comparisonSectionSubtitle}>
              Ordered from highest to lowest third-party estimated DR. Pricing,
              review times, scale figures, and outbound link{" "}
              <code className="font-mono text-xs">rel</code> attributes come
              strictly from live official pages. For LaunchNests&apos; weekly
              machine-checked database, see{" "}
              <Link href={ROUTES.DIRECTORIES} className={inlineTextLink}>
                launch directory database →
              </Link>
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
                    Directory
                  </TableHead>
                  <TableHead className="px-4 py-3.5 font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                    Est. DR (3rd-party)
                  </TableHead>
                  <TableHead className="px-4 py-3.5 font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                    Verified Link Type
                  </TableHead>
                  <TableHead className="px-4 py-3.5 font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                    Free Option
                  </TableHead>
                  <TableHead className="px-4 py-3.5 font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                    Paid Options
                  </TableHead>
                  <TableHead className="px-4 py-3.5 font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                    Review Time
                  </TableHead>
                  <TableHead className="px-4 py-3.5 font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                    Official Scale
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-dashed divide-border text-slate-600">
                {AI_DIRECTORIES.map((dir) => (
                  <TableRow
                    key={dir.name}
                    className="border-b border-dashed border-border hover:bg-slate-50/50"
                  >
                    <TableCell className="min-w-40 px-4 py-3.5 align-top font-semibold text-slate-900">
                      <a
                        href={dir.url}
                        target="_blank"
                        rel={NOFOLLOW_LINK_REL}
                        className="text-slate-900 hover:text-indigo-600 hover:underline"
                      >
                        {dir.name} ↗
                      </a>
                      <div className="mt-1 font-mono text-[10px] font-normal text-slate-400">
                        {dir.verifiedPages}
                      </div>
                    </TableCell>
                    <TableCell className="min-w-28 px-4 py-3.5 align-top font-mono text-xs text-slate-800">
                      {dir.estDr}
                    </TableCell>
                    <TableCell className="min-w-48 px-4 py-3.5 align-top whitespace-normal">
                      <span
                        className={
                          dir.isDofollow
                            ? "font-semibold text-emerald-700"
                            : "text-slate-600"
                        }
                      >
                        {dir.linkType}
                      </span>
                    </TableCell>
                    <TableCell className="min-w-48 px-4 py-3.5 align-top whitespace-normal">
                      {dir.freeOption}
                    </TableCell>
                    <TableCell className="min-w-48 px-4 py-3.5 align-top whitespace-normal">
                      {dir.paidOptions}
                    </TableCell>
                    <TableCell className="min-w-32 px-4 py-3.5 align-top whitespace-normal">
                      {dir.reviewTime}
                    </TableCell>
                    <TableCell className="min-w-36 px-4 py-3.5 align-top whitespace-normal">
                      {dir.officialScale}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>

        <section id="methodology" className="flex flex-col gap-4">
          <div>
            <h2 className={comparisonSectionTitle}>
              Verification rules &amp; exclusions
            </h2>
            <p className={comparisonSectionSubtitle}>
              How we filtered the market so only verifiable, established AI tool
              directories appear in this table.
            </p>
          </div>

          <FramedGrid className={dashedGrid2}>
            {VERIFICATION_NOTES.map((note) => (
              <div key={note.title} className={dashedGridCell}>
                <span className={monoLabel}>Verified rule</span>
                <h3 className="text-sm font-bold text-slate-900">
                  {note.title}
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {note.description}
                </p>
              </div>
            ))}
          </FramedGrid>
        </section>

        <section id="faq" className="flex flex-col gap-4">
          <div>
            <h2 className={comparisonSectionTitle}>
              Frequently asked questions
            </h2>
            <p className={comparisonSectionSubtitle}>
              Answers grounded in our December 2026 live directory verification.
            </p>
          </div>

          <div className={dashedFrame}>
            {FAQS.map((faq) => (
              <div key={faq.question} className={dashedFrameRow}>
                <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                  {faq.question}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>

        <RelatedResources currentPath={PAGE_PATH} />

        <ReadyToShowcaseCta
          title={`List your AI tool on ${SITE_CONFIG.name}`}
          description={`Get a permanent product or developer tool page, weekly launch visibility, and a dofollow backlink with the LaunchNests badge or ${PREMIUM_PLAN.name} (${PREMIUM_PLAN.price} ${PREMIUM_PLAN.period}).`}
          primaryActionLabel="Submit Your AI Tool"
          primaryActionHref={ROUTES.SUBMIT_TOOL}
          secondaryActionLabel="See Free Dofollow Directories"
          secondaryActionHref={ROUTES.DIRECTORIES_FREE_DOFOLLOW}
        />
      </div>
    </>
  )
}

export default AiToolDirectoriesGuidePage
