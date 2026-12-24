import assert from "node:assert/strict"
import test from "node:test"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { ComparisonHubSection } from "@/components/compare/comparison-hub-section"
import {
  UpcomingWeekList,
  type UpcomingWeekRow,
} from "@/components/launches/upcoming-week-list"
import { ITEM_KIND } from "@/constants/items"
import { ROUTES } from "@/constants/routes"

// No website, so the logo renders as initials: next/image does not load outside Next.js.
const ROW: UpcomingWeekRow = {
  href: "/tools/acme",
  name: "Acme",
  tagline: "Ships things",
  logoUrl: null,
  websiteUrl: "",
  itemKind: ITEM_KIND.TOOL,
  category: "DevOps",
  planName: "Premium",
  maker: "@ann",
  makerHref: "/makers/ann",
}

const renderRows = (rows: UpcomingWeekRow[]) =>
  renderToStaticMarkup(
    createElement(UpcomingWeekList, {
      weeks: [
        {
          id: "2027-W2",
          title: "Week 2, 2027 · Jan 11 – 17",
          slotSummary: "1 APPROVED",
          rows,
        },
      ],
    })
  )

test("an upcoming week keeps its anchor, listing link and maker link", () => {
  const html = renderRows([ROW])
  assert.match(html, /id="week-2027-W2"/)
  assert.match(html, /aria-labelledby="heading-2027-W2"/)
  assert.match(html, /<a [^>]*href="\/tools\/acme"[^>]*>Acme<\/a>/)
  assert.match(html, /<a [^>]*href="\/makers\/ann"[^>]*>@ann<\/a>/)
  assert.match(html, />DevOps<\/td>.*>Premium<\/td>/)
})

test("an upcoming row without a category or public maker shows plain text", () => {
  const named = renderRows([
    { ...ROW, category: null, maker: "Ann", makerHref: null },
  ])
  assert.match(named, />—<\/td>.*>Ann<\/td>/)
  const unnamed = renderRows([{ ...ROW, maker: null, makerHref: null }])
  assert.match(unnamed, />Premium<\/td><td[^>]*>—<\/td>/)
})

test("an empty upcoming queue points to the submit page", () => {
  const html = renderToStaticMarkup(
    createElement(UpcomingWeekList, { weeks: [] })
  )
  assert.ok(html.includes(`href="${ROUTES.SUBMIT}"`))
})

test("a comparison section links every comparison and the alternatives page", () => {
  const html = renderToStaticMarkup(
    createElement(ComparisonHubSection, {
      toolSlug: "docker",
      toolName: "Docker",
      links: [
        {
          slug: "docker-vs-podman",
          title: "Docker vs Podman",
          verdict: "Podman runs without a daemon.",
        },
      ],
    })
  )
  assert.match(html, /<section id="docker"/)
  assert.ok(html.includes(`href="${ROUTES.ALTERNATIVES("docker")}"`))
  assert.ok(html.includes(`href="${ROUTES.COMPARE("docker-vs-podman")}"`))
  assert.match(html, /Docker vs Podman →/)
  assert.match(html, /compared head to head with 1 alternatives/)
  assert.match(html, /Podman runs without a daemon\./)
})
