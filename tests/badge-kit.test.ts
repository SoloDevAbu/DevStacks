import test from "node:test"
import assert from "node:assert/strict"
import {
  BADGE_CHECK_OUTCOME,
  BADGE_DIALOG_COPY,
  BADGE_DIMENSIONS,
  BADGE_IMAGE_CACHE,
  BADGE_NOTICE,
  BADGE_STYLE,
} from "@/constants/badges"
import { TIER } from "@/constants/plans"
import { ROUTES } from "@/constants/routes"
import type { ListingKind } from "@/db/queries/badges/badge-listings"
import {
  getBadgeCheckMessage,
  getBadgeDialogCopy,
  getBadgeNotice,
} from "@/utils/badges/badge-copy"
import {
  BADGE_IMAGE_CACHE_CONTROL,
  getBadgeImageCacheKey,
  withBadgeImageCache,
} from "@/utils/badges/image-cache"
import { getSameSitePath } from "@/utils/auth/return-path"
import { getListingLinkReturnPath } from "@/utils/dashboard/return-path"

// SITE_CONFIG reads this once on import, so the modules that build addresses load after it is set.
process.env.NEXT_PUBLIC_SITE_URL = "https://www.launchnests.com"
const {
  getBadgeAiPrompt,
  getBadgeHtml,
  getBadgeImageUrl,
  getBadgeMarkdown,
  getBadgeSnippet,
  resolveBadgeStyle,
} = await import("@/utils/badges/embed-snippet")
const { findBadgeLink } = await import("@/lib/badges/check-link")

const SITE = "https://www.launchnests.com"
const PLACEMENT = { rank: 2, year: 2026, week: 50 }
const PAGE = new URL("https://maker.example/")
const KINDS: { type: ListingKind; path: string }[] = [
  { type: "tool", path: "/tools/acme" },
  { type: "product", path: "/products/acme" },
]
const STYLES = Object.values(BADGE_STYLE)
const PAID_TIERS = [TIER.PREMIUM, TIER.PREMIUM_PLUS]
const LINK_AT_RISK = /back to nofollow|is nofollow|while the badge|now Do-Follow/i

for (const { type, path } of KINDS) {
  for (const style of STYLES) {
    const badge = { slug: "acme", type, style, placement: PLACEMENT }
    const alt =
      style === BADGE_STYLE.RANKED
        ? "Weekly top 3 launch on LaunchNests"
        : "Featured on LaunchNests"
    const image = `${SITE}/api/badge/acme?style=${style}&type=${type}`

    test(`${type} ${style} badge links to the exact canonical address`, () => {
      const { width, height } = BADGE_DIMENSIONS[style]
      assert.equal(
        getBadgeHtml(badge),
        `<a href="${SITE}${path}" target="_blank" rel="noopener">
  <img src="${image}" alt="${alt}" width="${width}" height="${height}" />
</a>`
      )
      assert.equal(
        getBadgeMarkdown(badge),
        `[![${alt}](${image})](${SITE}${path})`
      )
      assert.equal(
        findBadgeLink(getBadgeHtml(badge), PAGE, path),
        BADGE_CHECK_OUTCOME.ACTIVE
      )
    })
  }

  test(`${type} badges already on makers' sites keep verifying`, () => {
    const oldLinks = [
      `<a href="${SITE}${path}?ref=badge" target="_blank">`,
      `<a href="https://launchnests.com${path}/?ref=badge">`,
      `<a href="${SITE}${path}" rel="noopener noreferrer">`,
    ]
    for (const link of oldLinks) {
      assert.equal(
        findBadgeLink(`${link}<img></a>`, PAGE, path),
        BADGE_CHECK_OUTCOME.ACTIVE
      )
    }
  })
}

test("only the shield uses Markdown", () => {
  const base = { slug: "acme", type: "tool" as const }
  assert.match(getBadgeSnippet({ ...base, style: BADGE_STYLE.SHIELD }), /^\[!\[/)
  assert.match(getBadgeSnippet({ ...base, style: BADGE_STYLE.DARK }), /^<a /)
})

test("a ranked badge without a placement claims no rank", () => {
  const badge = {
    slug: "acme",
    type: "tool" as const,
    style: BADGE_STYLE.RANKED,
    placement: null,
  }
  assert.match(getBadgeImageUrl(badge), /style=card/)
  assert.match(getBadgeHtml(badge), /alt="Featured on LaunchNests" width="216"/)
})

test("the ranked style is preselected only for a top-3 maker who has not chosen", () => {
  assert.equal(resolveBadgeStyle(null, PLACEMENT), BADGE_STYLE.RANKED)
  assert.equal(resolveBadgeStyle(null, null), BADGE_STYLE.CARD)
  assert.equal(resolveBadgeStyle(null, undefined), BADGE_STYLE.CARD)
  for (const style of STYLES) {
    assert.equal(resolveBadgeStyle(style, PLACEMENT), style)
  }
  assert.equal(resolveBadgeStyle(BADGE_STYLE.RANKED, null), BADGE_STYLE.CARD)
  assert.equal(resolveBadgeStyle(BADGE_STYLE.DARK, null), BADGE_STYLE.DARK)
})

test("free makers keep today's notices", () => {
  const free = { tier: TIER.FREE, status: "approved" }
  assert.equal(getBadgeNotice(free), BADGE_NOTICE.AVAILABLE)
  assert.equal(
    getBadgeNotice({ ...free, badgeCheckFailures: 2 }),
    BADGE_NOTICE.LOST
  )
  assert.equal(
    getBadgeNotice({ ...free, badgeVerified: true }),
    BADGE_NOTICE.ACTIVE
  )
  assert.equal(
    getBadgeNotice({ ...free, badgeVerified: true, badgeCheckFailures: 1 }),
    BADGE_NOTICE.AT_RISK
  )
  assert.equal(getBadgeNotice({ ...free, status: "pending" }), null)
})

test("paid makers get one optional invitation and never a nofollow warning", () => {
  for (const tier of PAID_TIERS) {
    const paid = { tier, status: "approved" }
    assert.equal(getBadgeNotice(paid), BADGE_NOTICE.PAID)
    assert.equal(
      getBadgeNotice({ ...paid, badgeCheckFailures: 2 }),
      BADGE_NOTICE.PAID
    )
    assert.equal(
      getBadgeNotice({ ...paid, badgeVerified: true, badgeCheckFailures: 1 }),
      BADGE_NOTICE.PAID
    )
    assert.equal(getBadgeNotice({ ...paid, badgeVerified: true }), null)
    assert.equal(getBadgeNotice({ ...paid, status: "pending" }), null)
  }
  assert.doesNotMatch(BADGE_NOTICE.PAID.body, LINK_AT_RISK)
})

test("dialog, verify message and AI prompt match the plan", () => {
  const badge = { slug: "acme", type: "tool" as const, style: BADGE_STYLE.CARD }
  const { ACTIVE, NOT_FOLLOWED, MISSING } = BADGE_CHECK_OUTCOME

  assert.equal(getBadgeDialogCopy(undefined), BADGE_DIALOG_COPY.UNKNOWN)
  assert.equal(getBadgeDialogCopy(TIER.FREE), BADGE_DIALOG_COPY.FREE)
  assert.match(getBadgeCheckMessage(ACTIVE, TIER.FREE), /now Do-Follow/)
  assert.match(getBadgeAiPrompt(badge, TIER.FREE), /Do not add rel="nofollow"/)

  for (const tier of PAID_TIERS) {
    const { description, embedHint } = getBadgeDialogCopy(tier)
    assert.match(description, /optional/)
    assert.doesNotMatch(`${description} ${embedHint}`, LINK_AT_RISK)
    assert.doesNotMatch(getBadgeCheckMessage(ACTIVE, tier), LINK_AT_RISK)
    assert.match(getBadgeCheckMessage(NOT_FOLLOWED, tier), /either way/)
    assert.equal(
      getBadgeCheckMessage(MISSING, tier),
      getBadgeCheckMessage(MISSING, TIER.FREE)
    )
    const prompt = getBadgeAiPrompt(badge, tier)
    assert.match(prompt, /badge is optional/)
    assert.doesNotMatch(prompt, /nofollow/)
    assert.ok(prompt.includes(getBadgeHtml(badge)))
  }
})

test("sign-in returns to the email link's own address", () => {
  assert.equal(
    getListingLinkReturnPath(ROUTES.DASHBOARD_TOOLS, { badge: "acme" }),
    "/dashboard/tools?badge=acme"
  )
  assert.equal(
    getListingLinkReturnPath(ROUTES.DASHBOARD_PRODUCTS, {
      upgrade: "acme",
      utm_source: "email",
    }),
    "/dashboard/products?upgrade=acme"
  )
  assert.equal(getListingLinkReturnPath(ROUTES.DASHBOARD_TOOLS, {}), null)
})

test("unsafe return addresses are refused", () => {
  const unsafe = [
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "acme&redirect=https://evil.example",
    "acme#@evil.example",
    "\r\nLocation: https://evil.example",
  ]
  for (const value of unsafe) {
    for (const name of ["redirect", "next", "callbackURL"]) {
      assert.equal(
        getListingLinkReturnPath(ROUTES.DASHBOARD_TOOLS, { [name]: value }),
        null
      )
    }
    const path = getListingLinkReturnPath(ROUTES.DASHBOARD_TOOLS, {
      badge: value,
    })
    const resolved = new URL(path!, SITE)
    assert.equal(resolved.origin, SITE)
    assert.equal(resolved.pathname, ROUTES.DASHBOARD_TOOLS)
    assert.deepEqual([...resolved.searchParams], [["badge", value]])
    assert.equal(resolved.hash, "")
  }
  assert.equal(
    getListingLinkReturnPath(ROUTES.DASHBOARD_TOOLS, { badge: ["a", "b"] }),
    null
  )
})

test("the sign-in modal keeps same-site addresses", () => {
  const kept = [
    ["/submit?type=tool&resume=schedule", "/submit?type=tool&resume=schedule"],
    ["/dashboard/tools?badge=acme#top", "/dashboard/tools?badge=acme#top"],
    [`${SITE}/pricing?plan=premium`, "/pricing?plan=premium"],
    ["submit", "/submit"],
  ]
  for (const [address, expected] of kept) {
    assert.equal(getSameSitePath(address, SITE), expected)
  }
  assert.equal(getSameSitePath(undefined, SITE), undefined)
})

test("the sign-in modal refuses outside addresses from ?redirect=", () => {
  const refused = [
    "https://evil.example",
    "https://evil.example/dashboard/tools?badge=acme",
    "https://www.launchnests.com@evil.example",
    "https://www.launchnests.com.evil.example",
    "http://www.launchnests.com/",
    "//evil.example",
    "///evil.example",
    "/\\evil.example",
    "\\\\evil.example",
    "/\t/evil.example",
    " //evil.example",
    "/.//evil.example",
    "/a/..//evil.example",
    "/%2e//evil.example",
    `${SITE}//evil.example`,
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)",
    "data:text/html,hi",
    `blob:${SITE}/id`,
  ]
  for (const address of refused) {
    assert.equal(getSameSitePath(address, SITE), undefined, address)
    const fromLink = new URLSearchParams(
      `redirect=${encodeURIComponent(address)}`
    ).get("redirect")!
    assert.equal(getSameSitePath(fromLink, SITE), undefined, address)
  }

  // Encoded twice, these stay ordinary characters in a path on this site.
  for (const address of ["/%2Fevil.example", "/%5Cevil.example", "%2F%2Fevil.example"]) {
    const path = getSameSitePath(address, SITE)!
    assert.equal(new URL(path, SITE).origin, SITE)
  }
})

const createFakeCache = () => {
  const entries = new Map<string, Response>()
  return {
    entries,
    match: async (key: RequestInfo | URL) => entries.get(String(key))?.clone(),
    put: async (key: RequestInfo | URL, response: Response) => {
      entries.set(String(key), response)
    },
  }
}

test("badge images are drawn once per cache period and errors are not stored", async () => {
  const cache = createFakeCache()
  const tasks: Promise<void>[] = []
  const load = (key: string, status = 200) =>
    withBadgeImageCache(
      key,
      async () => {
        draws += 1
        return new Response(`draw ${draws}`, { status })
      },
      (task) => void tasks.push(task()),
      cache
    )
  let draws = 0

  assert.equal(await (await load("a")).text(), "draw 1")
  await Promise.all(tasks)
  assert.equal(await (await load("a")).text(), "draw 1")
  assert.equal((await load("missing", 404)).status, 404)
  await Promise.all(tasks)
  assert.equal(cache.entries.has("missing"), false)
})

test("extra query parameters can't bypass the badge image cache", () => {
  const url = `${SITE}/api/badge/acme`
  assert.equal(
    getBadgeImageCacheKey(`${url}?type=tool&bust=1&style=ranked`),
    getBadgeImageCacheKey(`${url}?style=ranked&type=tool`)
  )
  assert.notEqual(
    getBadgeImageCacheKey(`${url}?style=ranked&type=tool`),
    getBadgeImageCacheKey(`${url}?style=card&type=tool`)
  )
})

test("a changed rank reaches visitors within a day", () => {
  const { FRESH_SECONDS, STALE_SECONDS } = BADGE_IMAGE_CACHE
  const storedRanking = FRESH_SECONDS
  const sharedCopy = FRESH_SECONDS
  const browserCopy = FRESH_SECONDS + STALE_SECONDS
  assert.ok(storedRanking + sharedCopy + browserCopy <= 24 * 60 * 60)
  assert.equal(
    BADGE_IMAGE_CACHE_CONTROL,
    `public, max-age=${FRESH_SECONDS}, stale-while-revalidate=${STALE_SECONDS}`
  )
})
