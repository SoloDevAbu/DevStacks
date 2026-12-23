import test from "node:test"
import assert from "node:assert/strict"
import { NextRequest } from "next/server"
import { middleware } from "@/middleware"
import { GET as getAiTxt } from "@/app/ai.txt/route"
import { GET as getMdCatalog } from "@/app/api/md/catalog/route"
import { GET as getCompareMd } from "@/app/api/md/compare/[slug]/route"
import { isStandaloneComparisonRoute } from "@/components/layout/app-layout-shell"
import {
  MARKDOWN_SUFFIX_ROUTES,
  MARKDOWN_TWIN_ROUTES,
} from "@/constants/markdown-twins"
import { CURATED_ALTERNATIVES } from "@/constants/alternatives"
import { UNEED_COMPARISON } from "@/constants/comparisons/uneed"
import { DIRECTORY_FACTS_CHECKED_ON } from "@/constants/directories"
import {
  LAUNCH_DIRECTORIES,
  getLaunchDirectory,
} from "@/constants/launch-directories"
import {
  formatFreeSlotFactLine,
  generateComparisonMarkdown,
} from "@/lib/seo/markdown-twins"
import { buildAlternativeEntries, toAlternativeRow } from "@/utils/alternatives"
import { buildDirectoryMarkdown } from "@/utils/directories/markdown"
import { formatLongDate } from "@/utils/date"
import { formatDirectoryPricesCheckedLabel } from "@/utils/directories/summary"
import { getCurrentWeek, isCompletedWeek } from "@/utils/iso-weeks"
import { buildSocialMetadata, formatMetaDescription } from "@/utils/seo"
import {
  buildToolComparisonMarkdown,
  getPairSlugIfCompared,
  getToolComparison,
} from "@/utils/tool-comparisons"

const makeSlotWeek = (isoWeek: number, freeSlotsRemaining: number) => ({
  isoYear: 2026,
  isoWeek,
  weekLabel: `Week ${isoWeek}`,
  dateRange: "",
  startDate: "",
  endDate: "",
  freeSlotsUsed: 5 - freeSlotsRemaining,
  freeSlotsRemaining,
  isFreeFull: freeSlotsRemaining === 0,
  approvedCount: 0,
  items: [],
})

test("isStandaloneComparisonRoute treats /producthunt-alternatives as full-width", () => {
  assert.equal(isStandaloneComparisonRoute("/producthunt-alternatives"), true)
  assert.equal(isStandaloneComparisonRoute("/producthunt-alternative"), true)
})

test("MARKDOWN_TWIN_ROUTES and MARKDOWN_SUFFIX_ROUTES resolve /producthunt-alternatives", () => {
  const twinMatch = MARKDOWN_TWIN_ROUTES.find((r) =>
    r.pattern.test("/producthunt-alternatives")
  )
  assert.ok(twinMatch)
  assert.equal(
    twinMatch.twin("/producthunt-alternatives".match(twinMatch.pattern)!),
    "/api/md/producthunt-alternatives"
  )

  const suffixMatch = MARKDOWN_SUFFIX_ROUTES.find((r) =>
    r.pattern.test("/producthunt-alternatives.md")
  )
  assert.ok(suffixMatch)
  assert.equal(
    suffixMatch.twin("/producthunt-alternatives.md".match(suffixMatch.pattern)!),
    "/api/md/producthunt-alternatives"
  )
})

test("formatFreeSlotFactLine handles singular, plural, full-week fallback, and null", () => {
  const now = new Date("2026-12-09T00:00:00Z")

  const singular = formatFreeSlotFactLine(
    {
      nextWeek: makeSlotWeek(51, 1),
      slotWeeks: [makeSlotWeek(51, 1)],
      scheduledWeeks: [],
      totalApprovedUpcoming: 0,
      lastUpdated: "",
    },
    now
  )
  assert.ok(singular.includes("1 free slot left in week 51"), singular)

  const plural = formatFreeSlotFactLine(
    {
      nextWeek: makeSlotWeek(51, 3),
      slotWeeks: [makeSlotWeek(51, 3)],
      scheduledWeeks: [],
      totalApprovedUpcoming: 0,
      lastUpdated: "",
    },
    now
  )
  assert.ok(plural.includes("3 free slots left in week 51"), plural)

  const nextOpenFallback = formatFreeSlotFactLine(
    {
      nextWeek: makeSlotWeek(51, 0),
      slotWeeks: [makeSlotWeek(51, 0), makeSlotWeek(52, 1)],
      scheduledWeeks: [],
      totalApprovedUpcoming: 0,
      lastUpdated: "",
    },
    now
  )
  assert.ok(
    nextOpenFallback.includes("week 51 free slots are full") &&
      nextOpenFallback.includes("1 free slot left"),
    nextOpenFallback
  )

  const allFullFallback = formatFreeSlotFactLine(
    {
      nextWeek: makeSlotWeek(51, 0),
      slotWeeks: [makeSlotWeek(51, 0)],
      scheduledWeeks: [],
      totalApprovedUpcoming: 0,
      lastUpdated: "",
    },
    now
  )
  assert.ok(
    allFullFallback.includes("free launch slots in week 51 are full") &&
      allFullFallback.includes("$15"),
    allFullFallback
  )

  const nullFallback = formatFreeSlotFactLine(null, now)
  assert.ok(nullFallback.includes("/upcoming"), nullFallback)
})

test("cross-category AlternativeRow toolSlug resolves cloudflare-vs-vercel, cloudflare-vs-netlify, and github-vs-linear", () => {
  const vercelRows = buildAlternativeEntries(
    CURATED_ALTERNATIVES.vercel.alternatives,
    []
  ).map(toAlternativeRow)
  const cloudflareInVercel = vercelRows.find(
    (r) => r.toolSlug === "cloudflare"
  )
  assert.ok(cloudflareInVercel)
  assert.equal(
    getPairSlugIfCompared("vercel", cloudflareInVercel.toolSlug),
    "cloudflare-vs-vercel"
  )

  const netlifyRows = buildAlternativeEntries(
    CURATED_ALTERNATIVES.netlify.alternatives,
    []
  ).map(toAlternativeRow)
  const cloudflareInNetlify = netlifyRows.find(
    (r) => r.toolSlug === "cloudflare"
  )
  assert.ok(cloudflareInNetlify)
  assert.equal(
    getPairSlugIfCompared("netlify", cloudflareInNetlify.toolSlug),
    "cloudflare-vs-netlify"
  )

  const linearRows = buildAlternativeEntries(
    CURATED_ALTERNATIVES.linear.alternatives,
    []
  ).map(toAlternativeRow)
  const githubInLinear = linearRows.find((r) => r.toolSlug === "github")
  assert.ok(githubInLinear)
  assert.equal(
    getPairSlugIfCompared("linear", githubInLinear.toolSlug),
    "github-vs-linear"
  )
})

test("buildToolComparisonMarkdown includes internalCompareSlug links in alternativesSection", () => {
  const lookup = getToolComparison("nginx-vs-traefik")
  assert.equal(lookup?.kind, "found")
  const md = buildToolComparisonMarkdown(
    lookup.comparison,
    "https://www.launchnests.com/compare/nginx-vs-traefik"
  )
  assert.ok(md.includes("/compare/caddy-vs-nginx"))
  assert.ok(md.includes("/compare/haproxy-vs-nginx"))
  assert.ok(md.includes("Compare with NGINX →"))
})

test("Uneed markdown twins include dynamic December callout when provided", () => {
  const callout = {
    lead: "Uneed's free line gives you a launch date at least 50 days out.",
    availability: "LaunchNests has open free slots in week 51.",
  }
  const compareMd = generateComparisonMarkdown(UNEED_COMPARISON, callout)
  assert.ok(compareMd.includes(callout.lead))
  assert.ok(compareMd.includes(callout.availability))

  const uneedDir = getLaunchDirectory("uneed")
  assert.ok(uneedDir)
  const dirMd = buildDirectoryMarkdown(uneedDir, undefined, callout)
  assert.ok(dirMd.includes(callout.lead))
  assert.ok(dirMd.includes(callout.availability))
})

test("formatDirectoryPricesCheckedLabel shows each directory's own check date", () => {
  const [base] = LAUNCH_DIRECTORIES
  const withDates = (dates: Record<string, string | undefined>) =>
    Object.entries(dates).map(([name, factsCheckedOn]) => ({
      ...base,
      name,
      factsCheckedOn,
    }))

  assert.equal(
    formatDirectoryPricesCheckedLabel(
      withDates({
        Alpha: undefined,
        Beta: undefined,
        Gamma: undefined,
        Delta: "2026-12-09",
        Epsilon: "2026-12-22",
        Zeta: "2026-12-22",
      })
    ),
    "Prices checked November 10, 2026 (Epsilon and Zeta: December 22, 2026; Delta: December 9, 2026)"
  )
  assert.equal(
    formatDirectoryPricesCheckedLabel(
      withDates({ Alpha: "2026-12-22", Beta: "2026-12-22" })
    ),
    "Prices checked December 22, 2026"
  )
  assert.equal(
    formatDirectoryPricesCheckedLabel(
      withDates({ Alpha: "2026-12-22" }),
      "Policies read"
    ),
    "Policies read December 22, 2026"
  )
})

test("formatDirectoryPricesCheckedLabel names every directory outside the main date", () => {
  const label = formatDirectoryPricesCheckedLabel(LAUNCH_DIRECTORIES)
  const mainDate = label.slice(0, label.indexOf(" ("))
  for (const { name, factsCheckedOn } of LAUNCH_DIRECTORIES) {
    const date = formatLongDate(factsCheckedOn ?? DIRECTORY_FACTS_CHECKED_ON)
    assert.ok(mainDate.endsWith(date) || label.includes(name), name)
  }
})

test("isCompletedWeek returns false for current/future weeks and true for past weeks", () => {
  const current = getCurrentWeek()
  assert.equal(isCompletedWeek(current.year, current.week), false)
  assert.equal(isCompletedWeek(current.year + 1, 1), false)
  assert.equal(isCompletedWeek(current.year - 1, 1), true)
})

test("buildSocialMetadata respects absoluteTitle and formatMetaDescription caps length", () => {
  const absolute = buildSocialMetadata({
    title: "Exact SERP Title",
    description: "Desc",
    url: "https://www.launchnests.com/compare/docker-vs-podman",
    absoluteTitle: true,
  })
  assert.equal(absolute.openGraph?.title, "Exact SERP Title")
  assert.equal(absolute.twitter?.title, "Exact SERP Title")

  const capped = formatMetaDescription("Word ".repeat(60))
  assert.ok(capped.length <= 155, `Expected <= 155, got ${capped.length}`)
})

test("middleware rewrites /producthunt-alternatives.md and Accept: text/markdown requests", () => {
  const suffixReq = new NextRequest(
    "https://www.launchnests.com/producthunt-alternatives.md"
  )
  const suffixRes = middleware(suffixReq)
  assert.equal(
    suffixRes.headers.get("x-middleware-rewrite"),
    "https://www.launchnests.com/api/md/producthunt-alternatives"
  )

  const acceptReq = new NextRequest(
    "https://www.launchnests.com/producthunt-alternatives",
    { headers: { accept: "text/markdown" } }
  )
  const acceptRes = middleware(acceptReq)
  assert.equal(
    acceptRes.headers.get("x-middleware-rewrite"),
    "https://www.launchnests.com/api/md/producthunt-alternatives"
  )

  const htmlReq = new NextRequest(
    "https://www.launchnests.com/producthunt-alternatives",
    { headers: { accept: "text/html" } }
  )
  const htmlRes = middleware(htmlReq)
  assert.equal(htmlRes.headers.get("x-middleware-rewrite"), null)
  assert.equal(
    htmlRes.headers.get("Link"),
    '<https://www.launchnests.com/producthunt-alternatives.md>; rel="alternate"; type="text/markdown"'
  )
  assert.ok(htmlRes.headers.get("Vary")?.includes("Accept"))
})

test("AI discovery and markdown twin routes serve /producthunt-alternatives and tool comparisons", async () => {
  const [aiRes, catalogRes, compareNginxRes] = await Promise.all([
    getAiTxt(),
    getMdCatalog(),
    getCompareMd(
      new Request("https://www.launchnests.com/api/md/compare/nginx-vs-traefik"),
      { params: Promise.resolve({ slug: "nginx-vs-traefik" }) }
    ),
  ])

  const [aiBody, catalogBody, compareNginxBody] = await Promise.all([
    aiRes.text(),
    catalogRes.text(),
    compareNginxRes.text(),
  ])

  assert.equal(aiRes.status, 200)
  assert.equal(catalogRes.status, 200)
  assert.equal(compareNginxRes.status, 200)
  assert.ok(aiBody.includes("/producthunt-alternatives"))
  assert.ok(catalogBody.includes("/producthunt-alternatives"))
  assert.ok(compareNginxBody.includes("/compare/caddy-vs-nginx"))
})
