import { NextResponse } from "next/server"
import { BLOG_ARTICLE_LABEL } from "@/constants/blog"
import { SITE_CONFIG } from "@/constants/site"
import { ROUTES } from "@/constants/routes"
import type { MakerProfile } from "@/types/entities"
import {
  getLaunchDate,
  type LaunchWeekSnapshot,
} from "@/lib/launches/launch-week"
import type { LaunchWeekSummary } from "@/lib/launches/launch-archive"
import type { UpcomingLaunchesSnapshot } from "@/db/queries/launches/upcoming"
import type { DecemberFreeSlotCallout } from "@/lib/launches/uneed-status"
import { PAID_WEEK_CHOICE, PLANS, TIER } from "@/constants/plans"
import { decodeSlug } from "@/utils/slug"
import { getListingPath, toAbsoluteUrl } from "@/utils/urls"
import { toIsoDate } from "@/utils/date"
import { LAUNCH_DATA_TOTAL_LAUNCHES } from "@/constants/guides/launch-data"
import { GUIDE_SLUGS } from "@/constants/guides/slugs"
import { formatWeeklyLaunchesSnapshotSentence } from "@/utils/launches/snapshot"
import {
  buildMakerSummary,
  collectMakerTopics,
} from "@/utils/makers/profile-seo"
import { hasLaunched } from "@/lib/catalog/visibility"
import { formatLaunchStart, formatWeekTitle, getISOWeekRange } from "@/utils/iso-weeks"
import type { PlatformComparison } from "@/types/comparison"
import {
  countryCodeToFlag,
  formatLocation,
} from "@/utils/country"

interface ToolTwinInput {
  name: string
  slug: string
  tagline?: string | null
  description?: string | null
  problemStatement?: string | null
  solution?: string | null
  uniqueValue?: string | null
  targetAudience?: string | null
  useCases?: string | string[] | null
  websiteUrl?: string | null
  logoUrl?: string | null
  appStoreUrl?: string | null
  playStoreUrl?: string | null
  chromeExtensionUrl?: string | null
  category?: string | null
  pricing?: string | null
  quickAnswer?: string | null
  buildsCount?: number | null
  upvotesCount?: number | null
  viewsCount?: number | null
  createdAt?: Date | string | null
  updatedAt?: Date | string | null
  launchYear?: number | null
  launchWeek?: number | null
  faqs?: Array<{ question: string; answer: string }> | null
  builtWithProducts?: Array<{
    name: string
    slug: string
    tagline?: string | null
  }> | null
  relatedTools?: Array<{
    name: string
    slug: string
    tagline?: string | null
    pricing?: string | null
  }> | null
}

interface ProductTwinInput {
  name: string
  slug: string
  tagline?: string | null
  description?: string | null
  problemStatement?: string | null
  solution?: string | null
  uniqueValue?: string | null
  websiteUrl?: string | null
  logoUrl?: string | null
  githubUrl?: string | null
  appStoreUrl?: string | null
  playStoreUrl?: string | null
  chromeExtensionUrl?: string | null
  category?: string | null
  tags?: string[] | null
  platforms?: string[] | null
  pricing?: string | null
  tier?: string | null
  builtWithTools?: Array<
    string | { name: string; toolSlug?: string | null }
  > | null
  likesCount?: number | null
  viewsCount?: number | null
  createdAt?: Date | string | null
  updatedAt?: Date | string | null
  launchYear?: number | null
  launchWeek?: number | null
  faqs?: Array<{ question: string; answer: string }> | null
  submitter?: {
    name?: string | null
  } | null
  relatedProducts?: Array<{
    name: string
    slug: string
    tagline?: string | null
  }> | null
}

export const generateToolMarkdown = (
  tool: ToolTwinInput,
  relatedBuildsCount = 0
): string => {
  const canonical = `${SITE_CONFIG.url}/tools/${tool.slug}`
  const createdDate = tool.createdAt
    ? new Date(tool.createdAt).toISOString().split("T")[0]
    : "2026-01-01"
  const updatedDate = tool.updatedAt
    ? new Date(tool.updatedAt).toISOString().split("T")[0]
    : createdDate

  const hasOverviewBlocks = Boolean(
    tool.problemStatement || tool.solution || tool.uniqueValue
  )

  const builtWithSection =
    tool.builtWithProducts && tool.builtWithProducts.length > 0
      ? tool.builtWithProducts
          .map(
            (p) =>
              `- [${p.name}](${SITE_CONFIG.url}/products/${p.slug}) — ${p.tagline ?? "Developer product"}`
          )
          .join("\n")
      : `- 0 products built with ${tool.name} yet. Built on ${tool.name}? [List it on ${SITE_CONFIG.name}](${SITE_CONFIG.url}${ROUTES.SHOWCASE_TOOL(tool.slug)}) and it shows up here.`

  const relatedToolsSection =
    tool.relatedTools && tool.relatedTools.length > 0
      ? `\n## Related Developer Tools in ${tool.category ?? "Developer Tools"}\n\n${tool.relatedTools
          .map(
            (t) =>
              `- [${t.name}](${SITE_CONFIG.url}/tools/${t.slug}) — ${t.tagline ?? "Developer tool"}`
          )
          .join("\n")}\n`
      : ""

  const isScheduledFuture = !hasLaunched({
    launchYear: tool.launchYear,
    launchWeek: tool.launchWeek,
  })
  const releaseDate =
    isScheduledFuture && tool.launchYear && tool.launchWeek
      ? getISOWeekRange(tool.launchYear, tool.launchWeek).startDate.toISOString()
      : undefined
  const scheduleBanner =
    isScheduledFuture && tool.launchYear && tool.launchWeek
      ? `\n> **Scheduled Launch (View-Only)**: Launches in Week ${tool.launchWeek}, ${tool.launchYear} (${formatLaunchStart(tool.launchYear, tool.launchWeek)}). Voting and comments open on launch day.\n`
      : ""

  return `# ${tool.name} — ${tool.tagline ?? "Developer Infrastructure & API"}

> ${tool.tagline ?? tool.description ?? `Developer tool cataloged on ${SITE_CONFIG.name}`}
${scheduleBanner}
\`\`\`yaml
url: "${canonical}"
website: "${tool.websiteUrl ?? ""}"
category: "${tool.category ?? "Developer Tools"}"
pricing: "${tool.pricing ?? "Free / Paid"}"
${isScheduledFuture ? `launch_status: "scheduled"\nlaunch_week: "${tool.launchYear}-W${String(tool.launchWeek).padStart(2, "0")}"\nrelease_date: "${releaseDate ?? ""}"\n` : ""}builds_count: ${tool.buildsCount ?? relatedBuildsCount}
upvotes: ${tool.upvotesCount ?? 0}
created: "${createdDate}"
updated: "${updatedDate}"
logo: "${tool.logoUrl ?? ""}"
\`\`\`

## About ${tool.name}

${tool.description ?? `${tool.name} is a developer tool and software building block cataloged on ${SITE_CONFIG.name}.`}${
    tool.quickAnswer ? `\n\n### Is ${tool.name} free?\n${tool.quickAnswer}` : ""
  }
${
  hasOverviewBlocks
    ? `\n## Key Features & Value Proposition\n\n### Problem Solved\n${tool.problemStatement ?? "Simplifies developer infrastructure and accelerates build cycles."}\n\n### Solution\n${tool.solution ?? `${tool.name} provides modern APIs and developer tooling.`}\n\n### Unique Advantage\n${tool.uniqueValue ?? `${tool.name} offers fast setup, reliability, and active community adoption.`}\n`
    : ""
}
## Community Impact & Usage
- **Verified Builds**: ${tool.buildsCount ?? relatedBuildsCount} developer products actively declare ${tool.name} in their tech stack.
- **Community Upvotes**: ${tool.upvotesCount ?? 0} upvotes on ${SITE_CONFIG.name}.
- **Pricing Model**: ${tool.pricing ?? "Not specified"}.

## Verified Products Built With ${tool.name}
${builtWithSection}
${relatedToolsSection}
## Integration & Official Links
- **Website**: ${tool.websiteUrl ?? canonical}
${tool.appStoreUrl ? `- **iOS App Store**: ${tool.appStoreUrl}\n` : ""}${tool.playStoreUrl ? `- **Google Play Store**: ${tool.playStoreUrl}\n` : ""}${tool.chromeExtensionUrl ? `- **Chrome Extension**: ${tool.chromeExtensionUrl}\n` : ""}- **${SITE_CONFIG.name} Profile**: ${canonical}
- **Machine Discovery**: ${SITE_CONFIG.url}/api/md/tools/${tool.slug}
${
  tool.faqs && tool.faqs.length > 0
    ? `\n## Frequently Asked Questions\n\n${tool.faqs.map((f) => `### ${f.question}\n\n${f.answer}`).join("\n\n")}\n`
    : ""
}`
}

export const generateProductMarkdown = (product: ProductTwinInput): string => {
  const canonical = `${SITE_CONFIG.url}/products/${product.slug}`
  const createdDate = product.createdAt
    ? new Date(product.createdAt).toISOString().split("T")[0]
    : "2026-01-01"
  const updatedDate = product.updatedAt
    ? new Date(product.updatedAt).toISOString().split("T")[0]
    : createdDate

  const toolsList = (product.builtWithTools ?? [])
    .map((t) => (typeof t === "string" ? t : t.name))
    .join(", ")
  const tagsList = (product.tags ?? []).join(", ")
  const platformsList = (product.platforms ?? []).join(", ")

  const relatedProductsSection =
    product.relatedProducts && product.relatedProducts.length > 0
      ? `\n## Related Products in ${product.category ?? "Developer Tools"}\n\n${product.relatedProducts
          .map(
            (p) =>
              `- [${p.name}](${SITE_CONFIG.url}/products/${p.slug}) — ${p.tagline ?? "Developer product"}`
          )
          .join("\n")}\n`
      : ""

  const isScheduledFuture = !hasLaunched({
    launchYear: product.launchYear,
    launchWeek: product.launchWeek,
  })
  const releaseDate =
    isScheduledFuture && product.launchYear && product.launchWeek
      ? getISOWeekRange(
          product.launchYear,
          product.launchWeek
        ).startDate.toISOString()
      : undefined
  const scheduleBanner =
    isScheduledFuture && product.launchYear && product.launchWeek
      ? `\n> **Scheduled Launch (View-Only)**: Launches in Week ${product.launchWeek}, ${product.launchYear} (${formatLaunchStart(product.launchYear, product.launchWeek)}). Voting and comments open on launch day.\n`
      : ""

  return `# ${product.name} — ${product.tagline ?? "Developer Product"}

> ${product.tagline ?? product.description ?? `Developer product on ${SITE_CONFIG.name}`}
${scheduleBanner}
\`\`\`yaml
url: "${canonical}"
website: "${product.websiteUrl ?? ""}"
tier: "${product.tier ?? "free"}"
${isScheduledFuture ? `launch_status: "scheduled"\nlaunch_week: "${product.launchYear}-W${String(product.launchWeek).padStart(2, "0")}"\nrelease_date: "${releaseDate ?? ""}"\n` : ""}likes: ${product.likesCount ?? 0}
views: ${product.viewsCount ?? 0}
category: "${product.category ?? "Developer Tools"}"
tags: "${tagsList}"
platforms: "${platformsList}"
pricing: "${product.pricing ?? "Free"}"
built_with: "${toolsList}"
maker: "${product.submitter?.name ?? "Independent Developer"}"
created: "${createdDate}"
updated: "${updatedDate}"
github: "${product.githubUrl ?? ""}"
logo: "${product.logoUrl ?? ""}"
\`\`\`

## About ${product.name}

${product.description ?? `${product.name} is a developer product cataloged on ${SITE_CONFIG.name}.`}

## Overview

### Problem
${product.problemStatement ?? "Modern software development presents complex integration and workflow challenges."}

### Solution
${product.solution ?? `${product.name} simplifies developer workflows with purpose-built tooling.`}

### What Makes It Unique
${product.uniqueValue ?? `${product.name} combines developer ergonomics with high performance.`}

## Tech Stack (Built With)
${
  product.builtWithTools && product.builtWithTools.length > 0
    ? product.builtWithTools
        .map((t) => {
          const name = typeof t === "string" ? t : t.name
          const slug =
            typeof t === "string"
              ? t.toLowerCase().replace(/\s+/g, "-")
              : (t.toolSlug ?? t.name.toLowerCase().replace(/\s+/g, "-"))
          return `- [${name}](${SITE_CONFIG.url}/tools/${slug})`
        })
        .join("\n")
    : "- Tech stack details available on the canonical product page."
}
${relatedProductsSection}
## Canonical & Machine Links
- **Product Page**: ${canonical}
- **Official Website**: ${product.websiteUrl ?? canonical}
${product.appStoreUrl ? `- **iOS App Store**: ${product.appStoreUrl}\n` : ""}${product.playStoreUrl ? `- **Google Play Store**: ${product.playStoreUrl}\n` : ""}${product.chromeExtensionUrl ? `- **Chrome Extension**: ${product.chromeExtensionUrl}\n` : ""}- **Markdown Twin**: ${SITE_CONFIG.url}/api/md/products/${product.slug}
${
  product.faqs && product.faqs.length > 0
    ? `\n## Frequently Asked Questions\n\n${product.faqs.map((f) => `### ${f.question}\n\n${f.answer}`).join("\n\n")}\n`
    : ""
}`
}

export const generateMakerMarkdown = (maker: MakerProfile): string => {
  const canonical = `${SITE_CONFIG.url}/makers/${maker.username}`
  const displayName = maker.name || `@${maker.username}`
  const summary = buildMakerSummary(maker, displayName)
  const topics = collectMakerTopics(maker)
  const createdDate = maker.createdAt
    ? new Date(maker.createdAt).toISOString().split("T")[0]
    : "2026-01-01"
  const flag = countryCodeToFlag(maker.country)
  const locationStr = formatLocation(maker.country, maker.state)

  const productsSection =
    maker.products && maker.products.length > 0
      ? `\n## Products by ${displayName}\n${maker.products
          .map(
            (p) =>
              `- [${p.name}](${SITE_CONFIG.url}/products/${p.slug}) — ${p.tagline}`
          )
          .join("\n")}\n`
      : ""

  const toolsSection =
    maker.tools && maker.tools.length > 0
      ? `\n## Developer Tools & Infrastructure by ${displayName}\n${maker.tools
          .map(
            (t) =>
              `- [${t.name}](${SITE_CONFIG.url}/tools/${t.slug}) — ${t.tagline}`
          )
          .join("\n")}\n`
      : ""

  const faqsSection =
    maker.faqs && maker.faqs.length > 0
      ? `\n## Frequently Asked Questions\n${maker.faqs.map((f) => `### ${f.question}\n\n${f.answer}`).join("\n\n")}\n`
      : ""

  return `# ${displayName} (@${maker.username}) ${flag}

> ${summary}

\`\`\`yaml
name: "${displayName}"
username: "${maker.username}"
location: "${locationStr}"
country: "${maker.country ?? ""}"
state: "${maker.state ?? ""}"
website: "${maker.websiteUrl ?? ""}"
twitter: "${maker.twitterUrl ?? ""}"
github: "${maker.githubUrl ?? ""}"
linkedin: "${maker.linkedinUrl ?? ""}"
products_count: ${maker.productsCount}
tools_count: ${maker.toolsCount}
topics: ${JSON.stringify(topics)}
joined: "${createdDate}"
url: "${canonical}"
\`\`\`

## About
${maker.description ?? summary}
${productsSection}${toolsSection}${faqsSection}
## Machine & Canonical Links
- **Maker Profile**: ${canonical}
- **Machine Twin**: ${SITE_CONFIG.url}/api/md/makers/${maker.username}
- **JSON API**: ${SITE_CONFIG.url}/v1/makers/${maker.username}
`
}

export const generateComparisonMarkdown = (
  comp: PlatformComparison,
  callout?: DecemberFreeSlotCallout | null
): string => {
  const competitor = comp.comparedPlatformProfile
  const ln = comp.launchNestsProfile
  const calloutBlock = callout
    ? `\n> **Note:** ${callout.lead} ${callout.availability} ([Check /upcoming](${toAbsoluteUrl(ROUTES.UPCOMING)}) | [Reserve a free slot](${toAbsoluteUrl(ROUTES.SUBMIT)}))\n`
    : ""

  return `# ${comp.heroTitle}

> ${comp.heroDescription}
${calloutBlock}
${comp.topLink ? `- ${comp.topLink.prompt} [${comp.topLink.label}](${toAbsoluteUrl(comp.topLink.href)})\n` : ""}- Canonical URL: ${comp.canonicalUrl}
- Facts checked: ${comp.factsCheckedOn}
- Written by: the ${ln.name} team. We run ${ln.name}, so weigh this accordingly.
- Sources: ${comp.sources.map((source) => source.url).join(", ")}

---

## Comparison Matrix: ${comp.comparedPlatformName} vs ${ln.name}

| Dimension | ${comp.comparedPlatformName} | ${ln.name} |
|---|---|---|
${comp.quickComparisonDimensions
  .map(
    (d) => `| **${d.label}** | ${d.competitorValue} | ${d.launchNestsValue} |`
  )
  .join("\n")}

---

## Platform Profiles

### About ${competitor.name}
- Tagline: ${competitor.tagline}
- Website: ${competitor.websiteUrl}
- Target Audience: ${competitor.primaryAudience}
- Discovery Model: ${competitor.discoveryLifespan}
- Pricing: ${competitor.pricingModel}

**Strengths:**
${competitor.keyStrengths.map((s) => `- ${s}`).join("\n")}

**Limitations:**
${competitor.keyLimitations.map((l) => `- ${l}`).join("\n")}

### About ${ln.name}
- Tagline: ${ln.tagline}
- Website: ${ln.websiteUrl}
- Target Audience: ${ln.primaryAudience}
- Discovery Model: ${ln.discoveryLifespan}
- Pricing: ${ln.pricingModel}

**Strengths:**
${ln.keyStrengths.map((s) => `- ${s}`).join("\n")}

**Limitations:**
${ln.keyLimitations.map((l) => `- ${l}`).join("\n")}

---

## Detailed Breakdown

${comp.deepDives
  .map(
    (deep, idx) => `### ${idx + 1}. ${deep.title}
*${deep.subtitle}*

- **${comp.comparedPlatformName} Approach:** ${deep.competitorAngle}
- **${ln.name} Approach:** ${deep.launchNestsAngle}
- **Practical Takeaway:** ${deep.practicalTakeaway}`
  )
  .join("\n\n")}

---

## Scenarios: Which Platform Should You Choose?

${comp.scenarios
  .map(
    (s) => `### ${s.title} (${s.badge})
**Recommended For:** ${s.recommendedFor}

${s.explanation}

${s.bulletPoints.map((b) => `- ${b}`).join("\n")}`
  )
  .join("\n\n")}

---

## ${comp.canYouUseBoth.heading}
*${comp.canYouUseBoth.subheading}*

${comp.canYouUseBoth.description}

${comp.canYouUseBoth.strategySteps
  .map(
    (step) => `### Step ${step.stepNumber}: ${step.title} (${step.timing})
- **Action:** ${step.action}
- **Outcome:** ${step.outcome}`
  )
  .join("\n\n")}

> ${comp.canYouUseBoth.summary}

---

## Frequently Asked Questions

${comp.faqs
  .map(
    (f) => `### ${f.question}
${f.answer}`
  )
  .join("\n\n")}
`
}

export interface BlogTwinInput {
  title: string
  slug: string
  metaDescription?: string | null
  excerpt?: string | null
  verdictSummary?: string | null
  pros?: string[] | null
  cons?: string[] | null
  content: string
  readingTimeMinutes?: number | null
  publishedAt?: Date | string | null
  updatedAt?: Date | string | null
  faqs?: Array<{ question: string; answer: string }> | null
  item?: {
    name: string
    tagline?: string | null
    websiteUrl?: string | null
    canonicalUrl?: string | null
    pricing?: string | null
    tier?: string | null
  } | null
}

const formatTwinList = (heading: string, items?: string[] | null): string =>
  items?.length
    ? `\n### ${heading}\n${items.map((item) => `- ${item}`).join("\n")}\n`
    : ""

export const generateBlogMarkdown = (data: BlogTwinInput): string => {
  const canonical = `${SITE_CONFIG.url}/blog/${data.slug}`
  const publishedDate = data.publishedAt
    ? new Date(data.publishedAt).toISOString().split("T")[0]
    : new Date().toISOString().split("T")[0]

  return `# ${data.title}

> ${data.excerpt ?? data.metaDescription ?? `${data.title} — Verified Launch Breakdown on ${SITE_CONFIG.name}`}

\`\`\`yaml
url: "${canonical}"
published: "${publishedDate}"
author: "${SITE_CONFIG.name}"
label: "${BLOG_ARTICLE_LABEL}"
reading_time: "${data.readingTimeMinutes ?? 5} min"
target_item: "${data.item?.name ?? ""}"
website: "${data.item?.websiteUrl ?? ""}"
\`\`\`

## Quick Verdict
${data.verdictSummary ?? data.excerpt ?? ""}
${formatTwinList("Key Strengths", data.pros)}${formatTwinList("Tradeoffs & Limitations", data.cons)}
---

${data.content}

${
  data.faqs && data.faqs.length > 0
    ? `\n---\n\n## Frequently Asked Questions\n\n${data.faqs
        .map((f) => `### ${f.question}\n${f.answer}`)
        .join("\n\n")}\n`
    : ""
}
---

## About ${data.item?.name ?? "This Project"}
- **Product Name**: ${data.item?.name ?? ""}
- **Official Website**: ${data.item?.websiteUrl ?? ""}
- **Pricing**: ${data.item?.pricing ?? "Not specified"}
- **Verified Directory Profile**: ${data.item?.canonicalUrl ?? `${SITE_CONFIG.url}/blog`}
`
}

export const formatFreeSlotFactLine = (
  upcomingSnapshot: UpcomingLaunchesSnapshot | null | undefined,
  now: Date = new Date()
): string => {
  const asOfDateLabel = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(now)

  const nextWeek = upcomingSnapshot?.nextWeek
  if (!nextWeek) {
    return `> Launches go live Monday 00:00 UTC; check ${SITE_CONFIG.url}${ROUTES.UPCOMING} for live weekly free slot availability.`
  }

  if (nextWeek.freeSlotsRemaining > 0) {
    const slotWord = nextWeek.freeSlotsRemaining === 1 ? "slot" : "slots"
    return `> As of ${asOfDateLabel}: ${nextWeek.freeSlotsRemaining} free ${slotWord} left in week ${nextWeek.isoWeek}; launches go live Monday 00:00 UTC (${SITE_CONFIG.url}${ROUTES.UPCOMING}).`
  }

  const nextOpenWeek = upcomingSnapshot.slotWeeks.find(
    (week) => week.freeSlotsRemaining > 0
  )
  if (nextOpenWeek) {
    const slotWord = nextOpenWeek.freeSlotsRemaining === 1 ? "slot" : "slots"
    return `> As of ${asOfDateLabel}: week ${nextWeek.isoWeek} free slots are full; next open week is week ${nextOpenWeek.isoWeek} (${nextOpenWeek.freeSlotsRemaining} free ${slotWord} left); launches go live Monday 00:00 UTC (${SITE_CONFIG.url}${ROUTES.UPCOMING}).`
  }

  return `> As of ${asOfDateLabel}: free launch slots in week ${nextWeek.isoWeek} are full; check ${SITE_CONFIG.url}${ROUTES.UPCOMING} for later weeks or launch in ${PAID_WEEK_CHOICE} on Premium (${PLANS[TIER.PREMIUM].price}).`
}

export const formatLaunchWeekHeading = (snapshot: LaunchWeekSnapshot): string =>
  formatWeekTitle(snapshot.year, snapshot.week)

export const formatLaunchWeekList = (snapshot: LaunchWeekSnapshot): string =>
  snapshot.items.length === 0
    ? "_No launches yet this week._"
    : snapshot.items
        .map((item, index) => {
          const kind = item.itemKind === "tool" ? "Developer tool" : "Product"
          const details = [kind, item.category, item.pricing]
            .filter(Boolean)
            .join(" · ")
          const launchedOn = toIsoDate(getLaunchDate(item, snapshot.startDate))
          return `${index + 1}. [${item.name}](${toAbsoluteUrl(getListingPath(item))}) — ${item.tagline} (${details}; launched ${launchedOn})`
        })
        .join("\n")

export const formatLaunchWeekSection = (
  snapshot: LaunchWeekSnapshot,
  title: string
): string => `## ${title} — ${formatLaunchWeekHeading(snapshot)}

${formatWeeklyLaunchesSnapshotSentence({ year: snapshot.year, week: snapshot.week, items: snapshot.items })} Last updated: ${snapshot.lastUpdated.toISOString()}.

${formatLaunchWeekList(snapshot)}`

export const formatPreviousWeeksSection = (
  summaries: LaunchWeekSummary[],
  current: LaunchWeekSnapshot,
  limit: number
): string => {
  const previousWeeks = summaries
    .filter(({ year, week }) => year !== current.year || week !== current.week)
    .slice(0, limit)
    .map(
      ({ year, week, count }) =>
        `- [${formatWeekTitle(year, week)}](${toAbsoluteUrl(ROUTES.LAUNCH_WEEK(year, week))}): ${count} launches`
    )

  return `### Previous Weeks

${previousWeeks.join("\n")}`
}

export const generateHomeMarkdown = (
  snapshot: LaunchWeekSnapshot
): string => `# ${SITE_CONFIG.name} — New product & developer tool launches this week

> ${SITE_CONFIG.description}

${formatLaunchWeekSection(snapshot, "This Week's Launches")}

## Explore

- [Trending](${toAbsoluteUrl(ROUTES.TRENDING)}): Community-ranked trending tools and products.
- [2026 Startup Launch Data](${toAbsoluteUrl(ROUTES.GUIDE(GUIDE_SLUGS.LAUNCH_DATA))}): What ${LAUNCH_DATA_TOTAL_LAUNCHES} launches tell us about maker stacks, pricing, and voting.
- [Developer tools](${toAbsoluteUrl(ROUTES.TOOLS)}) and [products](${toAbsoluteUrl(ROUTES.PRODUCTS)}) directories.
- [Launch your product](${toAbsoluteUrl(ROUTES.SUBMIT)}): Free launch with AI autofill.
- [llms.txt](${toAbsoluteUrl(ROUTES.LLMS_TXT)}) and the [markdown catalog](${toAbsoluteUrl(ROUTES.MARKDOWN_CATALOG)}) for agents.
`

export const generateLaunchWeekMarkdown = (
  snapshot: LaunchWeekSnapshot
): string => `# Product & developer tool launches — ${formatLaunchWeekHeading(snapshot)}

> Canonical: ${toAbsoluteUrl(ROUTES.LAUNCH_WEEK(snapshot.year, snapshot.week))}

${formatLaunchWeekSection(snapshot, "Launches")}

## More

- [This week's launches](${toAbsoluteUrl(ROUTES.HOME)})
`

export const createMarkdownResponse = (
  content: string,
  canonicalUrl: string,
  cacheControl = "public, max-age=3600, s-maxage=86400"
): NextResponse => {
  const tokens = Math.ceil(content.length / 4)

  return new NextResponse(content, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Location": encodeURI(decodeSlug(canonicalUrl)),
      "X-Markdown-Tokens": tokens.toString(),
      "X-AEO-Version": "1.0.0",
      "X-Robots-Tag": "noindex, follow",
      Vary: "Accept, Origin",
      "Cache-Control": cacheControl,
    },
  })
}
