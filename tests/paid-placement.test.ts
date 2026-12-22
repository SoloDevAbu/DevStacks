import test from "node:test"
import assert from "node:assert/strict"
import { PgDialect } from "drizzle-orm/pg-core"
import { asc, desc } from "drizzle-orm"
import { products, tools } from "@/db/schema"
import { PAID_TIERS, TIER, TIER_ORDER, type Tier } from "@/constants/plans"
import { PROMOTED_LABEL, TIER_SORT_WEIGHT } from "@/constants/rankings"
import { PAID_PLACEMENT_DAYS } from "@/constants/placement"
import { PLANS } from "@/constants/plans"
import { GET as getPricingMarkdown } from "@/app/pricing.md/route"
import { ABOUT_PAGE } from "@/constants/about"
import { TERMS_CATEGORIES } from "@/constants/terms"
import { FAQ_CATEGORIES, PRODUCT_CATEGORY_FAQS } from "@/constants/faqs"
import {
  applyPaidPlacement,
  compareByCommunityVotes,
  compareByTier,
} from "@/lib/rankings/compare"
import {
  buildPaidPlacement,
  getPaidPlacementStart,
  usesPaidPlacement,
} from "@/lib/rankings/placement"
import type { RankedItem } from "@/lib/rankings/types"
import { getCurrentWeek, shiftWeek } from "@/utils/iso-weeks"
import { formatWeekRankingNote } from "@/utils/launches/ranking-note"

const makeProduct = (
  id: string,
  tier: Tier,
  likesCount: number,
  commentsCount = 0
) =>
  ({ id, tier, likesCount, commentsCount, itemKind: "product" }) as RankedItem

const summarize = (
  items: { id: string; organicRank: number; isPromoted: boolean }[]
) =>
  items.map(({ id, organicRank, isPromoted }) => [id, organicRank, isPromoted])

test("plan order is Premium+, Premium, free and covers every tier", () => {
  const sorted = [...TIER_ORDER].sort((a, b) =>
    compareByTier({ tier: a }, { tier: b })
  )
  assert.deepEqual(sorted, [TIER.PREMIUM_PLUS, TIER.PREMIUM, TIER.FREE])
  assert.deepEqual(Object.keys(TIER_SORT_WEIGHT).sort(), [...TIER_ORDER].sort())
})

test("an unknown tier sorts with free listings", () => {
  const unknown = { tier: "legacy" as Tier }
  assert.equal(compareByTier(unknown, { tier: TIER.FREE }), 0)
  assert.ok(compareByTier(unknown, { tier: TIER.PREMIUM }) > 0)
})

test("applyPaidPlacement leads with paid plans and keeps the real vote rank", () => {
  const voteOrdered = [
    makeProduct("free-50", TIER.FREE, 50),
    makeProduct("premium-9", TIER.PREMIUM, 9),
    makeProduct("premium-5", TIER.PREMIUM, 5),
    makeProduct("free-2", TIER.FREE, 2),
    makeProduct("plus-0", TIER.PREMIUM_PLUS, 0),
  ]
  const snapshot = structuredClone(voteOrdered)

  assert.deepEqual(summarize(applyPaidPlacement(voteOrdered)), [
    ["plus-0", 5, true],
    ["premium-9", 2, true],
    ["premium-5", 3, true],
    ["free-50", 1, false],
    ["free-2", 4, false],
  ])
  assert.deepEqual(voteOrdered, snapshot)
})

test("applyPaidPlacement leaves a free-only list unchanged", () => {
  const items = ["a", "b", "c"].map((id) => makeProduct(id, TIER.FREE, 1))
  assert.deepEqual(summarize(applyPaidPlacement(items)), [
    ["a", 1, false],
    ["b", 2, false],
    ["c", 3, false],
  ])
  assert.deepEqual(applyPaidPlacement([]), [])
})

test("compareByCommunityVotes ignores the plan", () => {
  const items = [
    makeProduct("plus-0", TIER.PREMIUM_PLUS, 0),
    makeProduct("premium-3", TIER.PREMIUM, 3),
    makeProduct("free-3-comments", TIER.FREE, 3, 4),
    makeProduct("free-9", TIER.FREE, 9),
  ]
  assert.deepEqual(
    items.sort(compareByCommunityVotes).map(({ id }) => id),
    ["free-9", "free-3-comments", "premium-3", "plus-0"]
  )
})

test("placement applies to the default sort only", () => {
  assert.equal(usesPaidPlacement({}), true)
  assert.equal(usesPaidPlacement({ sortBy: "likes" }), true)
  assert.equal(usesPaidPlacement({ sortBy: "upvotes", q: "  " }), true)
  for (const sortBy of ["recent", "views", "builds"]) {
    assert.equal(usesPaidPlacement({ sortBy }), false)
  }
  assert.equal(usesPaidPlacement({ q: "auth" }), false)
  assert.equal(usesPaidPlacement({ q: "auth", sortBy: "likes" }), false)
})

test("the placement window is PAID_PLACEMENT_DAYS long", () => {
  const now = new Date("2026-12-22T10:00:00Z")
  assert.equal(PAID_PLACEMENT_DAYS, 30)
  assert.equal(
    getPaidPlacementStart(now).toISOString(),
    "2026-11-22T10:00:00.000Z"
  )
})

test("placement SQL binds dates as strings and ties the payment to the listing", () => {
  const now = new Date("2026-12-22T10:00:00Z")
  const dialect = new PgDialect()

  for (const [table, name, paymentColumn] of [
    [tools, "tools", "tool_id"],
    [products, "products", "product_id"],
  ] as const) {
    const { order, columns } = buildPaidPlacement(
      table,
      [desc(table.viewsCount), asc(table.id)],
      now
    )
    const promoted = dialect.sqlToQuery(order)
    assert.ok(
      promoted.sql.includes(`"payments"."${paymentColumn}" = "${name}"."id"`)
    )
    assert.ok(promoted.params.includes("succeeded"))
    assert.ok(PAID_TIERS.every((tier) => promoted.params.includes(tier)))
    assert.ok(promoted.params.every((param) => !(param instanceof Date)))
    assert.equal(
      promoted.params.filter((param) => param === "2026-11-22T10:00:00.000Z")
        .length,
      3
    )

    const rank = dialect.sqlToQuery(columns.organicRank.getSQL())
    assert.equal(
      rank.sql,
      `row_number() over (order by "${name}"."views_count" desc, "${name}"."id" asc)`
    )
  }
})

test("only an unfinished week's header mentions promoted listings", () => {
  const { year, week } = getCurrentWeek()
  const previous = shiftWeek(year, week, -1)
  assert.equal(
    formatWeekRankingNote(year, week),
    ". Promoted listings first, then ranked by community votes."
  )
  assert.equal(
    formatWeekRankingNote(previous.year, previous.week),
    ", ranked by community votes."
  )
})

test("ranking copy discloses paid placement and never claims votes alone decide the order", () => {
  const faqAnswer = FAQ_CATEGORIES.flatMap(({ items }) => items).find(
    ({ question }) => question.includes("ranking and voting system")
  )?.answer
  const categoryAnswer = PRODUCT_CATEGORY_FAQS.find(({ question }) =>
    question.includes("ranked within each category")
  )?.answer
  const copy = [
    faqAnswer,
    categoryAnswer,
    JSON.stringify(TERMS_CATEGORIES),
    JSON.stringify(ABOUT_PAGE),
  ]

  for (const text of copy) {
    assert.ok(text)
    assert.ok(text.includes(PROMOTED_LABEL))
    assert.ok(text.includes(`${PAID_PLACEMENT_DAYS} days`))
    assert.doesNotMatch(text, /ranked strictly by|purely on genuine/)
  }
})

test("plan taglines, features and the pricing table state how long paid placement lasts", async () => {
  const planCopy = Object.values(PLANS).flatMap((plan) => [
    plan.tagline,
    ...plan.features,
  ])
  const tableRow = (await getPricingMarkdown().text())
    .split("\n")
    .find((line) => line.includes("Page Placement**"))
  const promises = [...planCopy, tableRow ?? ""].filter((text) =>
    /(top|priority) placement|top priority/i.test(text)
  )

  assert.equal(promises.length, 5)
  for (const text of promises) {
    assert.ok(text.includes(`${PAID_PLACEMENT_DAYS} days`), text)
  }
})
