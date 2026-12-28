import type { Metadata } from "next"
import Link from "next/link"
import { CategoryFaqSection } from "@/components/shared/category-faqs"
import { CtaLinks } from "@/components/shared/cta-links"
import { DashedTable } from "@/components/shared/dashed-table"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { PageHeader } from "@/components/shared/page-header"
import { PageSection } from "@/components/shared/page-section"
import { RelatedGuides } from "@/components/shared/related-guides"
import { AI_PROMPTS } from "@/lib/prompts"
import {
  breadcrumbSchema,
  buildEntityGraph,
  faqSchema,
  safeJsonLd,
} from "@/lib/seo/schema"
import { cn } from "@/lib/utils"
import { PLANS, TIER } from "@/constants/plans"
import { SITE_CONFIG } from "@/constants/site"
import { ROUTES } from "@/constants/routes"
import { NOFOLLOW_LINK_REL } from "@/utils/urls"
import { buildSocialMetadata } from "@/utils/seo"
import {
  dashedRowCell,
  dashedRowGrid,
  inlineCode,
  inlineTextLink,
  mutedText,
  pageHeaderMeta,
  pageRow,
  pageRowText,
  pageRowTitle,
  textRowLink,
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
    freeOption:
      "Free ($0 forever); homepage/footer backlink required (1 dofollow link)",
    paidOptions: "Pro $36 one-time (3 permanent dofollow links, no backlink)",
    reviewTime: "Free ≤ 72h; Pro ≤ 24h",
    officialScale: "1,470 AI tools listed",
  },
  {
    name: "Dang.ai",
    url: "https://dang.ai/pricing",
    verifiedPages:
      "dang.ai/pricing & /tool/image-generation-ai-model-midjourney",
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
    paidOptions:
      "Fast Track $19 (nofollow); Starter $49 / Growth $149 / Partner $999 (dofollow)",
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
    verifiedPages:
      "futuretools.io/submit-a-tool, /tools/ankon-ai-kos341 & robots.txt",
    estDr: "~60–70",
    drSortValue: 65,
    linkType:
      "302 /go/ redirect (no nofollow, but /go/ Disallowed in robots.txt)",
    isDofollow: false,
    freeOption: "Free curated form (FAQ: >75% not approved)",
    paidOptions: "No paid listing tier",
    reviewTime: "Not guaranteed (~1 week)",
    officialScale: "Matt Wolfe curated AI directory",
  },
  {
    name: "OpenTools",
    url: "https://opentools.ai/launch",
    verifiedPages:
      "opentools.ai/launch, /friends/launch-tool & /tools/gpt-stylist",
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
    paidOptions:
      "Fast Track $99 one-time; Top Row $299/30d; Featured $399–$499/30d",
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
    paidOptions:
      "Fast Listing $79–$99; Verified $279–$299; Featured 3d $399–$499",
    reviewTime: "Client-side pricing table",
    officialScale: "Multi-language AI directory",
  },
  {
    name: "SaaS AI Tools",
    url: "https://saasaitools.com/get-featured/",
    verifiedPages:
      "saasaitools.com/join/, /get-featured/ & /listing/floor-plan-maker/",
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
    paidOptions:
      "Basic $79.99; Featured $99.99; Standard $149.99; Premium $499.99/mo",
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
    question:
      "Why were Toolify.ai, TopAI.tools, and TAAFT excluded from the table?",
    answer:
      "We only include directories whose official pricing/submission pages and live listing HTML could both be verified without anti-bot blocks. Toolify.ai, TopAI.tools, Easy With AI, and There's An AI For That individual tool pages returned 403 Cloudflare challenges during automated verification, so we excluded them rather than publishing unconfirmed link attributes.",
  },
  {
    question:
      "Are free AI tool directories worth submitting to if they are nofollow?",
    answer:
      "Yes, when they have real organic or newsletter traffic (such as FutureTools or Insidr.ai). Even nofollow directories drive referral users, brand searches, and AI crawler discovery, while verified dofollow directories like Twelve Tools, AI Tools Directory, AI Valley, and LaunchNests build direct domain authority.",
  },
] as const

const DIRECTORY_COLUMNS = [
  "Directory",
  "Est. DR (3rd-party)",
  "Verified Link Type",
  "Free Option",
  "Paid Options",
  "Review Time",
  "Official Scale",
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

      <div className="flex min-h-full flex-col bg-white">
        <PageBreadcrumb
          items={[
            { name: "Home", href: ROUTES.HOME },
            { name: "Guides", href: ROUTES.GUIDES },
            { name: "AI Tool Directories for Backlinks (2026)" },
          ]}
        />
        <PageHeader
          heading="AI Tool Directories for Backlinks in 2026 (Checked)"
          description={
            <>
              14 established AI tool directories sorted from highest to lowest
              estimated DR, with submission costs, review times, and HTML{" "}
              <code className={inlineCode}>rel</code> link attributes checked
              directly on live official pages—with zero unconfirmed entries.
            </>
          }
          aiPrompt={AI_PROMPTS.guide(PAGE_TITLE, PAGE_URL)}
          askAiLabel="ASK AI ABOUT THIS GUIDE"
          metrics={
            <>
              <CtaLinks
                primary={{
                  label: "Submit your AI tool free",
                  href: ROUTES.SUBMIT_TOOL,
                }}
                secondary={{
                  label: "Free dofollow directories",
                  href: ROUTES.DIRECTORIES_FREE_DOFOLLOW,
                }}
              />
              <p className={pageHeaderMeta}>
                <span>Official pages checked Dec 7, 2026</span>
                <span>14 verified AI directories</span>
                <span>Unconfirmed &amp; 403-blocked sites excluded</span>
                <Link
                  href={ROUTES.DIRECTORIES_LINK_CHECK_REPORT}
                  className={inlineTextLink}
                >
                  Weekly link check report →
                </Link>
              </p>
            </>
          }
        />

        <PageSection
          id="ai-directory-table"
          title="Verified AI tool directories (highest to lowest Est. DR)"
          description={
            <>
              Ordered from highest to lowest third-party estimated DR. Pricing,
              review times, scale figures, and outbound link{" "}
              <code className={inlineCode}>rel</code> attributes come strictly
              from live official pages. For {SITE_CONFIG.name}&apos; weekly
              machine-checked database, see{" "}
              <Link href={ROUTES.DIRECTORIES} className={inlineTextLink}>
                launch directory database →
              </Link>
            </>
          }
          flush
        >
          <DashedTable
            columns={DIRECTORY_COLUMNS}
            rows={AI_DIRECTORIES.map((dir) => [
              <div key="name" className="flex flex-col gap-1">
                <a
                  href={dir.url}
                  target="_blank"
                  rel={NOFOLLOW_LINK_REL}
                  className={textRowLink}
                >
                  {dir.name} ↗
                </a>
                <span className={cn(mutedText, "font-normal break-words")}>
                  {dir.verifiedPages}
                </span>
              </div>,
              dir.estDr,
              <span
                key="link"
                className={cn(
                  dir.isDofollow && "font-semibold text-emerald-700"
                )}
              >
                {dir.linkType}
              </span>,
              dir.freeOption,
              dir.paidOptions,
              dir.reviewTime,
              dir.officialScale,
            ])}
            wide
          />
        </PageSection>

        <PageSection
          id="methodology"
          title="Verification rules & exclusions"
          description="How we filtered the market so only verifiable, established AI tool directories appear in this table."
          flush
        >
          <div className={dashedRowGrid}>
            {VERIFICATION_NOTES.map((note) => (
              <div key={note.title} className={dashedRowCell}>
                <div className={cn(pageRow, "h-full")}>
                  <h3 className={pageRowTitle}>{note.title}</h3>
                  <p className={pageRowText}>{note.description}</p>
                </div>
              </div>
            ))}
          </div>
        </PageSection>

        <div id="faq">
          <CategoryFaqSection
            title="Frequently asked questions"
            description="Answers grounded in our December 2026 live directory verification."
            faqs={[...FAQS]}
          />
        </div>

        <RelatedGuides currentPath={PAGE_PATH} />

        <PageSection
          title={`List your AI tool on ${SITE_CONFIG.name}`}
          description={`Get a permanent product or developer tool page, weekly launch visibility, and a dofollow backlink with the ${SITE_CONFIG.name} badge or ${PREMIUM_PLAN.name} (${PREMIUM_PLAN.price} ${PREMIUM_PLAN.period}).`}
        >
          <CtaLinks
            primary={{
              label: "Submit your AI tool",
              href: ROUTES.SUBMIT_TOOL,
            }}
            secondary={{
              label: "See free dofollow directories",
              href: ROUTES.DIRECTORIES_FREE_DOFOLLOW,
            }}
          />
        </PageSection>
      </div>
    </>
  )
}

export default AiToolDirectoriesGuidePage
