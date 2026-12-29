import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import { getCuratedAlternatives } from "@/constants/alternatives"
import { ROUTES } from "@/constants/routes"
import { seedToolsData } from "@/db/seed"
import {
  buildAlternativeEntries,
  buildAlternativesMetaDescription,
  buildAlternativesTitle,
  toAlternativeRow,
} from "@/utils/alternatives"
import { META_DESCRIPTION_MAX_CHARS, SERP_TITLE_MAX_CHARS } from "@/utils/seo"
import {
  buildToolComparisonMarkdown,
  getAllToolComparisons,
  getToolComparison,
} from "@/utils/tool-comparisons"

const traefik = getCuratedAlternatives("traefik")
assert.ok(traefik)

const NGINX_VS_TRAEFIK = "nginx-vs-traefik"

test("Traefik has a seed definition and is allowed by the insert script", () => {
  const seed = seedToolsData.find(({ slug }) => slug === "traefik")
  assert.ok(seed)
  assert.equal(seed.pricing, traefik.profile.pricing)
  assert.match(
    readFileSync("scripts/add-catalog-tools.ts", "utf8"),
    /NEW_CATALOG_TOOL_SLUGS = \[[^\]]*"traefik"/
  )
})

test("Traefik title and description fit a search result", () => {
  const rows = buildAlternativeEntries(traefik.alternatives, []).map(
    toAlternativeRow
  )
  const title = buildAlternativesTitle("Traefik", rows, 2026)
  const description = buildAlternativesMetaDescription("Traefik", rows, 2026)
  assert.match(title, /^5 Traefik Alternatives \(2026\): Caddy/)
  assert.ok(title.length <= SERP_TITLE_MAX_CHARS, title)
  assert.ok(description.length <= META_DESCRIPTION_MAX_CHARS, description)
})

test("the Traefik page and NGINX vs Traefik link to each other", () => {
  assert.ok(
    traefik.relatedNote?.links.some(
      ({ href }) => href === ROUTES.COMPARE(NGINX_VS_TRAEFIK)
    )
  )
  const lookup = getToolComparison(NGINX_VS_TRAEFIK)
  assert.equal(lookup?.kind, "found")
  assert.equal(lookup.comparison.b.alternativesSlug, "traefik")
  assert.equal(
    lookup.comparison.alternativesSection?.moreLink?.href,
    ROUTES.ALTERNATIVES("traefik")
  )
  assert.match(
    buildToolComparisonMarkdown(lookup.comparison, "https://example.com"),
    /\[See all Traefik alternatives →\]\([^)]*\/alternatives\/traefik\)/
  )
})

test("NGINX vs Traefik targets the comparison, not Traefik alternatives", () => {
  const lookup = getToolComparison(NGINX_VS_TRAEFIK)
  assert.equal(lookup?.kind, "found")
  const { metaTitle, metaDescription, alternativesSection } = lookup.comparison
  assert.ok(metaTitle && metaDescription && alternativesSection)
  for (const text of [
    metaTitle,
    metaDescription,
    alternativesSection.heading,
  ]) {
    assert.doesNotMatch(text, /alternatives/i)
  }
  assert.match(metaTitle, /^NGINX vs Traefik/)
  assert.ok(metaTitle.length <= SERP_TITLE_MAX_CHARS, metaTitle)
  assert.ok(metaDescription.length <= META_DESCRIPTION_MAX_CHARS)
  assert.ok(alternativesSection.items.length < traefik.alternatives.length)
})

test("the Traefik page does not repeat the NGINX vs Traefik copy", () => {
  const lookup = getToolComparison(NGINX_VS_TRAEFIK)
  assert.equal(lookup?.kind, "found")
  const section = lookup.comparison.alternativesSection
  assert.ok(section)
  const pageCopy = JSON.stringify(traefik)
  for (const { name, summary } of section.items) {
    assert.ok(!pageCopy.includes(summary), name)
  }
  assert.ok(!pageCopy.includes(lookup.comparison.verdict))
})

test("listing Traefik adds no unwritten comparison pages", () => {
  const slugs = getAllToolComparisons()
    .map(({ slug }) => slug)
    .filter((slug) => slug.includes("traefik"))
  assert.deepEqual(slugs, [NGINX_VS_TRAEFIK])
})
