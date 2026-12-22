import test, { afterEach, beforeEach } from "node:test"
import assert from "node:assert/strict"
import { PgDialect } from "drizzle-orm/pg-core"
import { BADGE_CHECK } from "@/constants/badges"
import { EMAIL_TEMPLATE, RESEND_API_URL } from "@/constants/email"
import { TIER, type Tier } from "@/constants/plans"
import { products, tools } from "@/db/schema"
import {
  applyPaidPlacement,
  compareByCommunityVotes,
} from "@/lib/rankings/compare"
import { pickPodium } from "@/lib/rankings/podium"
import type { RankedItem } from "@/lib/rankings/types"

// SITE_CONFIG reads this once on import, so the modules that build addresses load after it is set.
process.env.NEXT_PUBLIC_SITE_URL = "https://www.launchnests.com"
process.env.DATABASE_URL ??= "postgres://nobody@127.0.0.1:1/unused"
const { X_SHARE_URL } = await import("@/constants/site")
const { formatPodiumLead, getResultsShareUrl } =
  await import("@/utils/launches/podium-copy")
const { sendWeeklyWinnerEmails } = await import("@/lib/email/weekly-winners")
const { runDailyBadgeJobs } = await import("@/lib/badges/daily-jobs")
const { communityOrder } = await import("@/lib/launches/launch-queries")

const SITE = "https://www.launchnests.com"
const MONDAY = new Date("2026-12-14T03:00:00Z")
const CREATED = "2026-12-01T10:00:00.000Z"

const makeItem = (
  id: string,
  votes: number,
  {
    kind = "product",
    comments = 0,
    createdAt = CREATED,
    tier = TIER.FREE,
    name = id,
  }: {
    kind?: "tool" | "product"
    comments?: number
    createdAt?: string
    tier?: Tier
    name?: string
  } = {}
) =>
  ({
    id,
    slug: id,
    name,
    tier,
    commentsCount: comments,
    createdAt,
    itemKind: kind,
    ...(kind === "tool" ? { upvotesCount: votes } : { likesCount: votes }),
  }) as unknown as RankedItem

const summarize = (items: readonly RankedItem[]) =>
  pickPodium(items).map(({ rank, item }) => [rank, item.id])

const permutations = <T>(items: T[]): T[][] =>
  items.length <= 1
    ? [items]
    : items.flatMap((item, i) =>
        permutations(items.toSpliced(i, 1)).map((rest) => [item, ...rest])
      )

test("the podium is the top 3 by votes and never includes a listing without votes", () => {
  assert.deepEqual(
    summarize([
      makeItem("d", 1),
      makeItem("a", 9, { kind: "tool" }),
      makeItem("c", 3, { kind: "tool" }),
      makeItem("b", 5),
    ]),
    [
      [1, "a"],
      [2, "b"],
      [3, "c"],
    ]
  )
  assert.deepEqual(summarize([makeItem("a", 2), makeItem("b", 0)]), [[1, "a"]])
  assert.deepEqual(summarize([makeItem("a", 0), makeItem("b", 0)]), [])
  assert.deepEqual(summarize([]), [])
})

test("a paid listing with fewer votes does not win, even from a list that shows it first", () => {
  const voteOrdered = [
    makeItem("free-9", 9),
    makeItem("free-7", 7),
    makeItem("free-5", 5),
    makeItem("plus-4", 4, { tier: TIER.PREMIUM_PLUS }),
  ]
  const displayed = applyPaidPlacement(voteOrdered) as RankedItem[]
  assert.equal(displayed[0].id, "plus-4")
  assert.deepEqual(summarize(displayed), [
    [1, "free-9"],
    [2, "free-7"],
    [3, "free-5"],
  ])
})

test("ties go to comments, then the earlier submission, then the lower id, in any input order", () => {
  const tied = [
    makeItem("e-comments", 4, { comments: 2 }),
    makeItem("d-early", 4, { createdAt: "2026-12-01T09:00:00.000Z" }),
    makeItem("a-same", 4, { kind: "tool" }),
    makeItem("b-same", 4),
    makeItem("c-late", 4, { createdAt: "2026-12-01T11:00:00.000Z" }),
  ]
  const expected = ["e-comments", "d-early", "a-same", "b-same", "c-late"]
  for (const items of permutations(tied)) {
    assert.deepEqual(
      summarize(items).map(([, id]) => id),
      expected.slice(0, 3)
    )
    assert.deepEqual(
      items.sort(compareByCommunityVotes).map(({ id }) => id),
      expected
    )
  }
})

test("a cached date string ranks the same as a Date", () => {
  const early = makeItem("z", 4, { createdAt: "2026-12-01T09:00:00.000Z" })
  const late = {
    ...makeItem("a", 4),
    createdAt: new Date(CREATED),
  } as unknown as RankedItem
  assert.ok(compareByCommunityVotes(early, late) < 0)
})

test("the database sorts by the same keys as the comparator", () => {
  const dialect = new PgDialect()
  for (const [table, name, votes] of [
    [tools, "tools", "upvotes_count"],
    [products, "products", "likes_count"],
  ] as const) {
    assert.deepEqual(
      communityOrder(table).map((key) => dialect.sqlToQuery(key).sql),
      [
        `"${name}"."${votes}" desc`,
        `"${name}"."comments_count" desc`,
        `date_trunc('milliseconds', "${name}"."created_at") asc`,
        `"${name}"."id" asc`,
      ]
    )
  }
})

interface SentEmail {
  to: string[]
  template: { id: string; variables: Record<string, string> }
  key: string
}

const realFetch = globalThis.fetch
const realEnv = { ...process.env }
let accepted: Map<string, SentEmail>
let requests: number

// Stands in for Resend: a repeated key returns the first response and sends nothing.
beforeEach(() => {
  accepted = new Map()
  requests = 0
  process.env.RESEND_API_KEY = "test-key"
  process.env.EMAIL_FROM = "LaunchNests <test@launchnests.test>"
  globalThis.fetch = async (input, init) => {
    assert.equal(String(input), RESEND_API_URL)
    requests += 1
    const key = new Headers(init?.headers).get("Idempotency-Key") ?? ""
    const body = JSON.parse(String(init?.body))
    if (!accepted.has(key)) accepted.set(key, { ...body, key })
    return Response.json({ id: key })
  }
})

afterEach(() => {
  globalThis.fetch = realFetch
  process.env.RESEND_API_KEY = realEnv.RESEND_API_KEY ?? ""
  process.env.EMAIL_FROM = realEnv.EMAIL_FROM ?? ""
})

const makeSources = (
  launches: RankedItem[],
  emails: Record<string, string>
) => {
  const weeks: { year: number; week: number }[] = []
  return {
    weeks,
    loadLaunches: async (week: { year: number; week: number }) => {
      weeks.push(week)
      return launches
    },
    loadMakerEmails: async () => new Map(Object.entries(emails)),
  }
}

test("emails go out on Monday UTC only, about the week that just ended", async () => {
  const sources = makeSources([makeItem("a", 3)], { a: "a@maker.test" })
  for (let day = 1; day <= 6; day += 1) {
    const now = new Date(MONDAY.getTime() + day * 24 * 60 * 60 * 1000)
    assert.deepEqual(await sendWeeklyWinnerEmails(now, sources), {
      attempted: 0,
      sent: 0,
      failed: 0,
    })
  }
  assert.equal(sources.weeks.length, 0)
  assert.equal(requests, 0)

  await sendWeeklyWinnerEmails(new Date("2026-12-14T00:00:00Z"), sources)
  await sendWeeklyWinnerEmails(new Date("2026-12-14T23:59:59Z"), sources)
  assert.deepEqual(sources.weeks, [
    { year: 2026, week: 50 },
    { year: 2026, week: 50 },
  ])
  assert.equal(accepted.size, 1)
})

test("the first Monday of a year reports the last week of the year before", async () => {
  const sources = makeSources([makeItem("a", 3)], { a: "a@maker.test" })
  await sendWeeklyWinnerEmails(new Date("2027-01-04T03:00:00Z"), sources)
  await sendWeeklyWinnerEmails(new Date("2025-12-29T03:00:00Z"), sources)

  assert.deepEqual(sources.weeks, [
    { year: 2026, week: 53 },
    { year: 2025, week: 52 },
  ])
  const [newYear] = accepted.values()
  assert.equal(newYear.key, "weekly-winner/a/2026-W53")
  assert.equal(
    newYear.template.variables.RESULTS_URL,
    `${SITE}/launches/2026/week-53`
  )
})

test("the email carries the rank, links and badge code as text", async () => {
  const name = `Tom & "Jerry" <b>`
  const sources = makeSources(
    [makeItem("first", 5), makeItem("acme", 3, { kind: "tool", name })],
    { acme: "acme@maker.test" }
  )
  assert.deepEqual(await sendWeeklyWinnerEmails(MONDAY, sources), {
    attempted: 1,
    sent: 1,
    failed: 0,
  })

  const [{ to, template }] = accepted.values()
  const { variables } = template
  assert.deepEqual(to, ["acme@maker.test"])
  assert.equal(template.id, EMAIL_TEMPLATE.WEEKLY_WINNER)
  assert.deepEqual(Object.keys(variables).sort(), [
    "BADGE_CODE",
    "BADGE_CODE_HTML",
    "BADGE_URL",
    "LISTING_NAME",
    "LISTING_NAME_HTML",
    "RANK_LABEL",
    "RESULTS_URL",
    "WEEK_LABEL",
  ])
  assert.equal(variables.RANK_LABEL, "#2")
  assert.equal(variables.WEEK_LABEL, "Week 50, 2026 (Dec 7 – 13)")
  assert.equal(variables.RESULTS_URL, `${SITE}/launches/2026/week-50`)
  assert.equal(variables.BADGE_URL, `${SITE}/dashboard/tools?badge=acme`)
  assert.equal(variables.LISTING_NAME, name)
  assert.doesNotMatch(variables.LISTING_NAME_HTML, /[<>"]/)
  assert.match(variables.BADGE_CODE, /^<a href=/)
  assert.match(variables.BADGE_CODE, /style=ranked&type=tool/)
  assert.doesNotMatch(variables.BADGE_CODE_HTML, /[<>"]/)
  assert.match(variables.BADGE_CODE_HTML, /^&lt;a href=&quot;/)
  assert.ok(Object.values(variables).every((value) => value.length <= 2000))
})

test("winners without an email address are skipped and keep their rank", async () => {
  const sources = makeSources(
    [makeItem("catalog", 9, { kind: "tool" }), makeItem("made", 5)],
    { made: "made@maker.test" }
  )
  assert.deepEqual(await sendWeeklyWinnerEmails(MONDAY, sources), {
    attempted: 1,
    sent: 1,
    failed: 0,
  })
  const [email] = accepted.values()
  assert.equal(email.template.variables.RANK_LABEL, "#2")
})

test("a week without votes sends nothing", async () => {
  const sources = makeSources([makeItem("a", 0)], { a: "a@maker.test" })
  assert.deepEqual(await sendWeeklyWinnerEmails(MONDAY, sources), {
    attempted: 0,
    sent: 0,
    failed: 0,
  })
  assert.equal(requests, 0)
})

test("a repeated run uses the same keys, so nobody is emailed twice", async () => {
  const launches = ["a", "b", "c", "d"].map((id, i) => makeItem(id, 9 - i))
  const emails = Object.fromEntries(
    launches.map(({ id }) => [id, `${id}@maker.test`])
  )
  const sources = makeSources(launches, emails)
  await sendWeeklyWinnerEmails(MONDAY, sources)
  await sendWeeklyWinnerEmails(new Date("2026-12-14T09:30:00Z"), sources)

  assert.equal(requests, 6)
  assert.deepEqual(
    [...accepted.keys()],
    [
      "weekly-winner/a/2026-W50",
      "weekly-winner/b/2026-W50",
      "weekly-winner/c/2026-W50",
    ]
  )
})

test("a refused email is reported as failed, without logging an address", async (t) => {
  const log = t.mock.method(console, "error", () => undefined)
  globalThis.fetch = async (_input, init) =>
    String(init?.body).includes("a@maker.test")
      ? Response.json({ message: "template not found" }, { status: 422 })
      : Response.json({ id: "ok" })
  const sources = makeSources([makeItem("a", 3), makeItem("b", 2)], {
    a: "a@maker.test",
    b: "b@maker.test",
  })
  assert.deepEqual(await sendWeeklyWinnerEmails(MONDAY, sources), {
    attempted: 2,
    sent: 1,
    failed: 1,
  })
  const lines = log.mock.calls.map(({ arguments: args }) => args.join(" "))
  assert.ok(
    lines.some((line) =>
      line.includes("1 of 2 weekly winner emails failed for 2026-W50")
    )
  )
  assert.ok(lines.every((line) => !line.includes("@maker.test")))
})

test("a rerun the same Monday sends only what failed before", async (t) => {
  t.mock.method(console, "error", () => undefined)
  const resend = globalThis.fetch
  const sources = makeSources([makeItem("a", 3), makeItem("b", 2)], {
    a: "a@maker.test",
    b: "b@maker.test",
  })
  globalThis.fetch = async (input, init) =>
    String(init?.body).includes("b@maker.test")
      ? Response.json({ message: "unavailable" }, { status: 503 })
      : resend(input, init)
  assert.deepEqual(await sendWeeklyWinnerEmails(MONDAY, sources), {
    attempted: 2,
    sent: 1,
    failed: 1,
  })
  assert.deepEqual([...accepted.keys()], ["weekly-winner/a/2026-W50"])

  globalThis.fetch = resend
  const later = new Date("2026-12-14T23:30:00Z")
  assert.deepEqual(await sendWeeklyWinnerEmails(later, sources), {
    attempted: 2,
    sent: 2,
    failed: 0,
  })
  assert.deepEqual(
    [...accepted.keys()],
    ["weekly-winner/a/2026-W50", "weekly-winner/b/2026-W50"]
  )
})

const makeJobs = (
  overrides: Partial<NonNullable<Parameters<typeof runDailyBadgeJobs>[0]>> = {}
) => {
  const limits: number[] = []
  return {
    limits,
    jobs: {
      sendWinnerEmails: async () => ({ attempted: 3, sent: 3, failed: 0 }),
      recheckBadges: async (limit: number) => {
        limits.push(limit)
        return []
      },
      pruneRateLimits: async () => undefined,
      ...overrides,
    },
  }
}

const fail = async () => {
  throw new Error("boom")
}

test("emails and badge checks together never exceed the badge batch", async () => {
  const { jobs, limits } = makeJobs()
  assert.deepEqual(await runDailyBadgeJobs(jobs), {
    isOk: true,
    winnerEmails: { attempted: 3, sent: 3, failed: 0 },
    badges: [],
  })
  assert.deepEqual(limits, [BADGE_CHECK.BATCH_SIZE - 3])
})

test("a run with a failed email is not reported as ok", async () => {
  const winnerEmails = { attempted: 3, sent: 2, failed: 1 }
  const { jobs } = makeJobs({ sendWinnerEmails: async () => winnerEmails })
  assert.deepEqual(await runDailyBadgeJobs(jobs), {
    isOk: false,
    winnerEmails,
    badges: [],
  })
})

test("neither job can stop the other", async () => {
  const emailsFail = makeJobs({ sendWinnerEmails: fail })
  assert.deepEqual(await runDailyBadgeJobs(emailsFail.jobs), {
    isOk: false,
    winnerEmails: null,
    badges: [],
  })
  assert.deepEqual(emailsFail.limits, [BADGE_CHECK.BATCH_SIZE])

  const badgesFail = makeJobs({ recheckBadges: fail, pruneRateLimits: fail })
  assert.deepEqual(await runDailyBadgeJobs(badgesFail.jobs), {
    isOk: false,
    winnerEmails: { attempted: 3, sent: 3, failed: 0 },
    badges: null,
  })
})

test("results copy names the winners only when there are any", () => {
  const items = [makeItem("Acme & Co", 3), makeItem("Beta", 2)]
  const share = { weekLabel: "Week 50", year: 2026, pageUrl: `${SITE}/w` }
  const [one] = pickPodium(items)

  assert.equal(formatPodiumLead([]), "")
  assert.equal(formatPodiumLead([one]), "Weekly winner: Acme & Co. ")
  assert.equal(
    formatPodiumLead(pickPodium(items)),
    "Weekly winners: Acme & Co and Beta. "
  )

  const url = new URL(
    getResultsShareUrl({ ...share, podium: pickPodium(items), launchCount: 2 })
  )
  assert.equal(`${url.origin}${url.pathname}`, X_SHARE_URL)
  assert.equal(url.searchParams.get("url"), share.pageUrl)
  assert.match(url.searchParams.get("text") ?? "", /votes: Acme & Co and Beta$/)

  const quiet = new URL(
    getResultsShareUrl({ ...share, podium: [], launchCount: 1 })
  )
  assert.match(quiet.searchParams.get("text") ?? "", /^1 launch on /)
})
