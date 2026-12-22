import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import test from "node:test"
import { NextRequest } from "next/server"
import { GET as getAiTxt } from "@/app/ai.txt/route"
import { GET as getMarkdownCatalog } from "@/app/api/md/catalog/route"
import { GET as getComparisonMarkdown } from "@/app/api/md/compare/[slug]/route"
import sitemap from "@/app/sitemap"
import { getAllComparisons } from "@/constants/comparisons"
import { SMOL_LAUNCH_COMPARISON } from "@/constants/comparisons/smol-launch"
import {
  PRODUCT_HUNT_ALTERNATIVES_COUNT,
  PRODUCT_HUNT_ALTERNATIVES_DESCRIPTION,
  PRODUCT_HUNT_ALTERNATIVES_INTRO,
  PRODUCT_HUNT_ALTERNATIVES_LINK_CHECK_HEADING,
  PRODUCT_HUNT_ALTERNATIVES_LIST,
  PRODUCT_HUNT_ALTERNATIVES_TITLE,
  PRODUCT_HUNT_ALTERNATIVES_UNMEASURED_NOTE,
} from "@/constants/comparisons/roundup"
import { DIRECTORY_COPY } from "@/constants/directories"
import { FOOTER_COLUMNS } from "@/constants/footer-navigation"
import {
  getLaunchDirectory,
  LAUNCH_DIRECTORIES,
} from "@/constants/launch-directories"
import { ROUTES } from "@/constants/routes"
import { config, middleware } from "@/middleware"
import { describeDirectory } from "@/utils/directories/description"
import {
  buildDirectoriesHubMarkdown,
  buildFilteredDirectoriesMarkdown,
} from "@/utils/directories/markdown"
import { installFakeDb } from "./helpers/fake-db"

// ScrollLaunch has a comparison page but no /directories entry yet.
const COMPARISONS_WITHOUT_DIRECTORY = new Set(["scrolllaunch"])

const comparisons = getAllComparisons()

test("Peerlist and Smol Launch are registered comparisons", () => {
  const paths = comparisons.map(({ routePath }) => routePath)
  assert.ok(paths.includes(ROUTES.PEERLIST_ALTERNATIVE))
  assert.ok(paths.includes(ROUTES.SMOLLAUNCH_ALTERNATIVE))
  assert.equal(new Set(paths).size, paths.length)
})

for (const { slug, directorySlug, routePath } of comparisons) {
  test(`${routePath} has a page, middleware lines and a markdown twin`, async () => {
    assert.ok(existsSync(`app${routePath}/page.tsx`), "page file is missing")
    assert.ok(config.matcher.includes(routePath), "page matcher is missing")
    assert.ok(
      config.matcher.includes(`${routePath}.md`),
      ".md matcher is missing"
    )

    const rewrite = middleware(
      new NextRequest(`https://www.launchnests.com${routePath}.md`)
    ).headers.get("x-middleware-rewrite")
    assert.ok(rewrite, ".md path is not rewritten")

    const twinSlug = new URL(rewrite).pathname.replace("/api/md/compare/", "")
    const response = await getComparisonMarkdown(new Request(rewrite), {
      params: Promise.resolve({ slug: twinSlug }),
    })
    assert.equal(response.status, 200)
    assert.match(await response.text(), new RegExp(routePath))
  })

  test(`${routePath} and its directory entry link to each other`, () => {
    const directory = getLaunchDirectory(directorySlug ?? slug)
    if (COMPARISONS_WITHOUT_DIRECTORY.has(slug)) {
      assert.equal(directory, undefined, "remove it from the exceptions")
      return
    }
    assert.equal(directory?.comparisonPath, routePath)
  })
}

test("the footer, ai.txt and the markdown catalog list every comparison", async () => {
  const footerPaths = FOOTER_COLUMNS.flatMap(({ links }) =>
    links.map(({ href }) => href)
  )
  const aiTxt = await getAiTxt().text()
  const catalog = await getMarkdownCatalog().text()

  for (const { routePath } of comparisons) {
    assert.ok(footerPaths.includes(routePath), `footer: ${routePath}`)
    assert.ok(aiTxt.includes(`${routePath},`), `ai.txt: ${routePath}`)
    assert.ok(catalog.includes(`\`${routePath}\``), `catalog: ${routePath}`)
  }
})

test("the Product Hunt alternatives count comes from the list everywhere", () => {
  assert.ok(
    PRODUCT_HUNT_ALTERNATIVES_LIST.some(
      ({ directorySlug }) => directorySlug === "peerlist"
    )
  )
  for (const copy of [
    PRODUCT_HUNT_ALTERNATIVES_TITLE,
    PRODUCT_HUNT_ALTERNATIVES_DESCRIPTION,
    PRODUCT_HUNT_ALTERNATIVES_INTRO,
    PRODUCT_HUNT_ALTERNATIVES_LINK_CHECK_HEADING,
  ]) {
    assert.match(copy, new RegExp(`\\b${PRODUCT_HUNT_ALTERNATIVES_COUNT}\\b`))
  }

  for (const file of [
    "app/llms.txt/route.ts",
    "app/llms-full.txt/route.ts",
    "app/api/md/catalog/route.ts",
    "app/api/md/producthunt-alternatives/route.ts",
    "app/producthunt-alternatives/page.tsx",
    "constants/comparisons/product-hunt.ts",
  ]) {
    assert.doesNotMatch(
      readFileSync(file, "utf8"),
      /\b\d+ (Product Hunt alternatives|launch (sites|platforms))/i,
      `${file} has a hardcoded count`
    )
  }
})

test("a platform we can't check says why, in the directory and the roundup", () => {
  for (const { name, sample, unmeasuredReason } of LAUNCH_DIRECTORIES) {
    assert.ok(sample || unmeasuredReason, `${name} has no reason`)
  }
  assert.match(PRODUCT_HUNT_ALTERNATIVES_UNMEASURED_NOTE, /Peerlist Launchpad/)
})

test("only measured directories promise a weekly link check", () => {
  for (const directory of LAUNCH_DIRECTORIES) {
    assert.equal(
      describeDirectory(directory).includes("weekly machine check"),
      Boolean(directory.sample),
      directory.name
    )
  }
  assert.match(
    readFileSync("app/directories/[slug]/page.tsx", "utf8"),
    /check=\{latest\}\s+isMeasured=\{Boolean\(directory\.sample\)\}/
  )
})

test("markdown directory tables say which links are never measured", () => {
  const latestChecks = new Map()
  const tables = [
    buildDirectoriesHubMarkdown(latestChecks),
    buildFilteredDirectoriesMarkdown({
      title: "All",
      description: "All directories",
      path: ROUTES.DIRECTORIES,
      directories: LAUNCH_DIRECTORIES,
      latestChecks,
    }),
  ]
  for (const table of tables) {
    for (const { name, slug, sample } of LAUNCH_DIRECTORIES) {
      const row = table
        .split("\n")
        .find((line) => line.includes(`${ROUTES.DIRECTORY(slug)})`))
      const label = sample
        ? DIRECTORY_COPY.NOT_CHECKED
        : DIRECTORY_COPY.NOT_MEASURED
      assert.ok(row?.endsWith(`| ${label} |`), name)
    }
  }
})

test("every Smol Launch section says its pages differ on the badge", () => {
  const { heroDescription, comparedPlatformProfile, faqs, deepDives } =
    SMOL_LAUNCH_COMPARISON
  const requirements = SMOL_LAUNCH_COMPARISON.quickComparisonDimensions.find(
    ({ key }) => key === "requirements"
  )
  const queue = deepDives.find(({ id }) => id === "free-queue")
  const freeFaq = faqs.find(
    ({ question }) => question === "Is Smol Launch free?"
  )
  for (const copy of [
    heroDescription,
    comparedPlatformProfile.pricingModel,
    requirements?.competitorValue,
    queue?.competitorAngle,
    freeFaq?.answer,
  ]) {
    assert.match(copy ?? "", /pricing page/)
    assert.match(
      copy ?? "",
      /home page and launch guide also describe 50 plain/
    )
  }
})

test("the sitemap lists every comparison and the Peerlist review", async () => {
  installFakeDb()
  const paths = (await sitemap()).map(({ url }) => new URL(url).pathname)

  for (const { routePath } of comparisons) {
    assert.ok(paths.includes(routePath), routePath)
  }
  assert.ok(paths.includes(ROUTES.DIRECTORY("peerlist")))
})

// The llms.txt handler needs Next's cache, so its source is checked instead of its output.
test("llms.txt generates its comparison links instead of listing them by hand", () => {
  const source = readFileSync("app/llms.txt/route.ts", "utf8")
  assert.match(source, /getAllComparisons\(\)/)
  assert.doesNotMatch(source, /\/[a-z]+-alternative\b/)
})
