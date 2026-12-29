import test, { after, before, beforeEach, describe, mock } from "node:test"
import assert from "node:assert/strict"
import { NextRequest } from "next/server"
import {
  SKIP_WITHOUT_DATABASE,
  TEST_PLAN_PRODUCT,
  createTestDatabase,
  insertListing,
  insertUser,
  readListing,
  readRefundsDue,
} from "./helpers/test-database"
import {
  REWARD_RULE_TEXTS,
  REWARD_SUMMARY,
  getRewardPrice,
} from "@/constants/rewards"
import { getPaymentProblem } from "@/lib/payments/verify-webhook-payment"
import { getISOWeek, shiftWeek } from "@/utils/iso-weeks"
import { getCommentLength, getSiteKey, hashComment } from "@/utils/rewards/comment"

const DAY_MS = 24 * 60 * 60 * 1000
const FIRST_DAY = new Date("2026-12-14T12:00:00Z")
const LONG = "This is a thoughtful comment about how the product handles its imports and what I would change first."

test("the prices and rules follow the Premium price", () => {
  assert.deepEqual([10, 25, 50].map(getRewardPrice), ["$13.50", "$11.25", "$7.50"])
  assert.match(REWARD_SUMMARY, /^Comment on 3 of this week's launches/)
  assert.ok(REWARD_RULE_TEXTS.some((rule) => rule.includes("Premium ($15) only")))
})

test("padding, case and punctuation don't make a comment longer or new", () => {
  assert.equal(getCommentLength(`  a ${" ".repeat(100)} b `), 3)
  assert.equal(hashComment("Great tool, really!"), hashComment("great   TOOL really"))
  assert.notEqual(hashComment("Great tool"), hashComment("Great tools"))
})

test("one website is one domain, except on hosts that many makers share", () => {
  assert.equal(getSiteKey("https://www.acme.dev/pricing"), getSiteKey("http://acme.dev"))
  assert.notEqual(getSiteKey("https://github.com/a/b"), getSiteKey("https://github.com/a/c"))
})

describe("weekly rewards", { skip: SKIP_WITHOUT_DATABASE }, () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>
  let counting: typeof import("@/db/queries/rewards/count-comment")
  let state: typeof import("@/db/queries/rewards/state")
  let program: typeof import("@/db/queries/rewards/start")
  let checkout: typeof import("@/app/api/checkout/route")
  let settle: typeof import("@/db/queries/payments/settle-listing")
  let packs: typeof import("@/db/queries/payments/launch-packs")
  let adminRewards: typeof import("@/db/queries/admin/rewards")
  let adminComments: typeof import("@/db/queries/admin/comments")
  let submissions: typeof import("@/db/queries/admin/submissions")
  let commentRoute: typeof import("@/app/api/products/[slug]/comments/route")
  let userId: string
  let makerId: string
  let sent: Record<string, unknown> = {}
  let nextText = 0

  const inWeek = (index: number) => new Date(FIRST_DAY.getTime() + index * 7 * DAY_MS)

  before(async () => {
    database = await createTestDatabase()
    Object.assign(process.env, {
      BETTER_AUTH_SECRET: "test-only-secret-that-is-long-enough-000",
      BETTER_AUTH_URL: "http://localhost:3000",
      DODO_PAYMENTS_API_KEY: "test-only",
      DODO_PAYMENTS_ENVIRONMENT: "test_mode",
      DODO_PRODUCT_PREMIUM_LISTING: TEST_PLAN_PRODUCT,
      DODO_PRODUCT_PREMIUM_PLUS_LISTING_29: "prod_plus",
      DODO_DISCOUNT_REWARD_10: "CODE10",
      DODO_DISCOUNT_REWARD_25: "CODE25",
      DODO_DISCOUNT_REWARD_50: "CODE50",
    })
    mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
      sent = JSON.parse(String(init.body))
      return Response.json({ checkout_url: "https://pay.example.test", session_id: "sess" })
    })
    const { auth } = await import("@/lib/auth")
    mock.method(auth.api, "getSession", async () => ({
      user: { id: userId, email: "fan@example.test", name: "Fan" },
    }))
    counting = await import("@/db/queries/rewards/count-comment")
    state = await import("@/db/queries/rewards/state")
    program = await import("@/db/queries/rewards/start")
    checkout = await import("@/app/api/checkout/route")
    settle = await import("@/db/queries/payments/settle-listing")
    packs = await import("@/db/queries/payments/launch-packs")
    adminRewards = await import("@/db/queries/admin/rewards")
    adminComments = await import("@/db/queries/admin/comments")
    submissions = await import("@/db/queries/admin/submissions")
    commentRoute = await import("@/app/api/products/[slug]/comments/route")
  })
  after(async () => {
    mock.restoreAll()
    await database?.drop()
  })
  beforeEach(async () => {
    await database.sql`DELETE FROM admin_audit_log`
    await database.sql`DELETE FROM rate_limit_buckets`
    await database.reset()
    userId = await insertUser(database.sql)
    makerId = await insertUser(database.sql)
  })

  const launchIn = (now: Date, owner = makerId, itemType: "product" | "tool" = "product") => {
    const { isoYear, isoWeek } = getISOWeek(now)
    return insertListing(database.sql, { userId: owner, itemType, year: isoYear, week: isoWeek, status: "approved" })
  }

  const comment = async (
    now: Date,
    {
      itemId,
      author = userId,
      body = `${LONG} Note ${++nextText}.`,
      itemType = "product",
    }: { itemId?: string; author?: string; body?: string; itemType?: "product" | "tool" } = {}
  ) => {
    const id = itemId ?? (await launchIn(now, makerId, itemType))
    const { sql } = database
    const [saved] = await sql`
      INSERT INTO ${sql(`${itemType}_comments`)} (${sql(`${itemType}_id`)}, user_id, body)
      VALUES (${id}, ${author}, ${body}) RETURNING id, body`
    const [listing] = await sql`SELECT * FROM ${sql(`${itemType}s`)} WHERE id = ${id}`
    const result = await counting.countRewardComment({
      userId: author,
      itemType,
      listing: {
        id,
        submitterId: listing.submitter_id,
        launchYear: listing.launch_year,
        launchWeek: listing.launch_week,
        createdAt: listing.created_at,
      },
      comment: { id: saved.id, body: saved.body },
      now,
    })
    return { ...result, commentId: saved.id as string, isNull: result === null }
  }

  const finishWeek = async (index: number, author = userId) => {
    const now = inWeek(index)
    const first = await comment(now, { author })
    await comment(now, { author, itemType: "tool" })
    const last = await comment(now, { author })
    return { earned: last.earnedPercent, firstCommentId: first.commentId }
  }

  const finishFourWeeks = async (author = userId) => {
    for (const index of [0, 1, 2, 3]) await finishWeek(index, author)
  }

  // Later code reads the real clock, so rewards must not have run out by then.
  const keepValid = () =>
    database.sql`UPDATE rewards SET expires_at = now() + interval '20 days' WHERE expires_at IS NOT NULL`

  const held = async (now = new Date()) => (await state.getRewardState(userId, now)).held

  const buy = (body: Record<string, unknown>) =>
    checkout.POST(
      new NextRequest("http://localhost:3000/api/checkout", {
        method: "POST",
        body: JSON.stringify({ paymentType: "listing", tier: "premium", itemType: "product", ...body }),
      })
    )

  const myListing = () => {
    const { year, week } = shiftWeek(getISOWeek(new Date()).isoYear, getISOWeek(new Date()).isoWeek, 3)
    return insertListing(database.sql, { userId, year, week })
  }

  const readRewards = () =>
    database.sql`SELECT * FROM rewards WHERE user_id = ${userId} ORDER BY iso_year, iso_week, created_at`

  const approvePending = async () => {
    const [{ id }] = await adminRewards.getPendingFreeLaunches()
    assert.equal(await adminRewards.decideFreeLaunch({ id, decision: "approve", adminId: makerId }), true)
    return id
  }

  test("three comments finish a week, and four weeks go 10, 25, 50, free", async () => {
    const now = inWeek(0)
    assert.equal((await comment(now)).done, 1)
    const second = await comment(now, { itemType: "tool" })
    assert.deepEqual([second.done, second.earnedPercent, second.nextPercent], [2, null, 10])
    const third = await comment(now)
    assert.deepEqual([third.earnedPercent, third.isWeekDone, third.nextPercent], [10, true, 25])
    assert.equal((await comment(now)).earnedPercent, null)

    assert.equal((await finishWeek(1)).earned, 25)
    assert.equal((await finishWeek(2)).earned, 50)
    assert.equal((await held(inWeek(2)))?.percentOff, 50)
    assert.equal((await finishWeek(3)).earned, 100)
    assert.equal((await held(inWeek(3)))?.status, "pending")
    assert.equal((await finishWeek(4)).earned, 10)
  })

  test("on the live site, rewards start with the first Monday rollover", async () => {
    process.env.DODO_PAYMENTS_ENVIRONMENT = "live_mode"
    const mergedOn = new Date("2026-12-16T15:00:00Z")
    const firstMonday = new Date("2026-12-21T00:00:00Z")
    const startAt = async (now: Date) => (await state.getRewardState(userId, now)).startsAt
    try {
      assert.deepEqual(await startAt(mergedOn), firstMonday)
      assert.equal((await comment(mergedOn)).isNull, true)
      await program.startRewards(mergedOn)
      assert.deepEqual(await startAt(mergedOn), firstMonday)

      await program.startRewards(new Date("2026-12-21T00:00:30Z"))
      await program.startRewards(new Date("2026-12-28T00:00:30Z"))
      assert.deepEqual(await startAt(mergedOn), firstMonday)
      assert.equal(await startAt(inWeek(1)), null)
      assert.equal((await finishWeek(1)).earned, 10)
    } finally {
      process.env.DODO_PAYMENTS_ENVIRONMENT = "test_mode"
      await database.sql`DELETE FROM reward_program`
    }
  })

  test("a missed week starts again, but keeps the discount until it runs out", async () => {
    await finishWeek(0)
    await finishWeek(1)
    assert.equal((await finishWeek(3)).earned, 10)
    assert.equal((await held(inWeek(3)))?.percentOff, 25)
    assert.equal((await held(inWeek(6)))?.percentOff, 10)
    assert.equal(await held(inWeek(9)), null)
  })

  test("comments that are short, repeated, copied or on an own launch don't count", async () => {
    const now = inWeek(0)
    const itemId = await launchIn(now)
    assert.equal((await comment(now, { itemId, body: "Nice!" })).verdict, "too_short")
    assert.equal((await comment(now, { itemId, body: `Nice!${" ".repeat(90)}ok` })).verdict, "too_short")
    assert.equal((await comment(now, { itemId, body: LONG })).verdict, "counted")
    assert.equal((await comment(now, { itemId })).verdict, "repeat")
    assert.equal((await comment(now, { body: LONG.toUpperCase() })).verdict, "copied")
    assert.equal((await comment(now, { author: makerId, body: LONG })).verdict, "own_launch")
    assert.equal((await comment(now, { itemId: await launchIn(now, userId) })).verdict, "own_launch")
    assert.equal((await state.getRewardState(userId, now)).done, 1)
    assert.equal((await comment(now, { itemId: await launchIn(inWeek(-1)) })).isNull, true)
  })

  test("a copy of a comment that never counted is refused too", async () => {
    const now = inWeek(0)
    const itemId = await launchIn(now, userId)
    const other = await insertUser(database.sql)
    assert.equal((await comment(now, { itemId, author: userId, body: LONG })).verdict, "own_launch")
    assert.equal((await comment(now, { itemId, author: other, body: LONG })).verdict, "copied")
  })

  test("comments posted at the same moment earn one reward", async () => {
    const now = inWeek(0)
    await Promise.all([1, 2, 3, 4].map(() => comment(now)))
    assert.deepEqual((await readRewards()).map((row) => row.percent_off), [10])
  })

  test("the comment route saves the comment and reports progress", async () => {
    const itemId = await launchIn(new Date())
    const post = (body: string) =>
      commentRoute.POST(
        new NextRequest("http://localhost:3000/api/x", { method: "POST", body: JSON.stringify({ body }) }),
        { params: Promise.resolve({ slug: `item-${itemId}` }) }
      )
    const response = await post(LONG)
    assert.equal(response.status, 201)
    const { data, reward } = await response.json()
    assert.equal(data.body, LONG)
    assert.deepEqual([reward.verdict, reward.done], ["counted", 1])

    await database.sql`ALTER TABLE reward_comments RENAME TO reward_comments_gone`
    try {
      const saved = await post("Still saved while the rewards tables are missing")
      assert.equal(saved.status, 201)
      assert.equal((await saved.json()).reward, null)
    } finally {
      await database.sql`ALTER TABLE reward_comments_gone RENAME TO reward_comments`
    }

    for (let sentComments = 0; sentComments < 18; sentComments++) await post(`Comment ${sentComments}`)
    assert.equal((await post("One too many")).status, 429)
  })

  test("a discount is taken at checkout and used once the payment lands", async () => {
    await finishWeek(0)
    await finishWeek(1)
    await keepValid()
    const itemId = await myListing()
    const reward = (await held())!

    const response = await buy({ itemId, rewardId: reward.id })
    assert.equal(response.status, 200)
    const { paymentId } = await response.json()
    assert.deepEqual(sent.discount_codes, ["CODE25"])
    assert.deepEqual(sent.product_cart, [{ product_id: TEST_PLAN_PRODUCT, quantity: 1, amount: 1500 }])
    assert.equal((sent.feature_flags as Record<string, unknown>).allow_discount_code, false)
    const [payment] = await database.sql`SELECT * FROM payments WHERE id = ${paymentId}`
    assert.equal(payment.amount, 1125)
    assert.equal((await held())?.id, reward.id)

    await settle.settleListingPayment({ paymentId, dodoPaymentId: "dodo_1" })
    assert.equal((await readListing(database.sql, itemId)).tier, "premium")
    assert.equal(await held(), null)
    assert.deepEqual((await readRewards()).map((row) => row.status), ["replaced", "used"])
    assert.equal((await finishWeek(2)).earned, 10)
  })

  test("a second payment with the same discount is flagged for the owner", async () => {
    await finishWeek(0)
    await keepValid()
    const reward = (await held())!
    const open = async () => (await (await buy({ itemId: await myListing(), rewardId: reward.id })).json()).paymentId
    const [first, second] = [await open(), await open()]
    await settle.settleListingPayment({ paymentId: first, dodoPaymentId: "dodo_1" })
    await settle.settleListingPayment({ paymentId: second, dodoPaymentId: "dodo_2" })
    assert.equal((await readRefundsDue(database.sql, first)).length, 0)
    const [mark] = await readRefundsDue(database.sql, second)
    assert.equal(mark.kind, "check")
    assert.match(mark.reason, /discount was already used/)
  })

  test("a refund gives the discount back, and only for the payment it was used on", async () => {
    await finishWeek(0)
    await keepValid()
    const reward = (await held())!
    const open = async () => (await (await buy({ itemId: await myListing(), rewardId: reward.id })).json()).paymentId
    const [first, second] = [await open(), await open()]
    await settle.settleListingPayment({ paymentId: first, dodoPaymentId: "dodo_1" })
    await settle.settleListingPayment({ paymentId: second, dodoPaymentId: "dodo_2" })
    await settle.refundPayment({ paymentId: second, dodoPaymentId: "dodo_2" })
    assert.equal(await held(), null)
    await settle.refundPayment({ paymentId: first, dodoPaymentId: "dodo_1" })
    assert.equal((await held())?.id, reward.id)
  })

  test("checkout refuses a discount it can't honour, and never charges more without saying so", async () => {
    await finishWeek(0)
    await keepValid()
    const { id: rewardId } = (await held())!
    const itemId = await myListing()
    const refused = async (body: Record<string, unknown>) => {
      const response = await buy(body)
      assert.equal(response.status, 409)
      assert.equal((await response.json()).code, "reward_unavailable")
    }
    await refused({ itemId, rewardId, tier: "premium+" })
    await refused({ rewardId })
    await refused({ itemId, rewardId: "3f0c6a4e-0f4d-4d3b-9d0e-3a5f2a1b7c11" })

    delete process.env.DODO_DISCOUNT_REWARD_10
    await refused({ itemId, rewardId })
    process.env.DODO_DISCOUNT_REWARD_10 = "CODE10"

    await database.sql`UPDATE rewards SET expires_at = now() - interval '1 minute'`
    await refused({ itemId, rewardId })
    assert.equal((await database.sql`SELECT 1 FROM payments`).length, 0)
    assert.equal((await buy({ itemId })).status, 200)
    assert.equal(sent.discount_codes, undefined)
  })

  test("one website uses one reward every 3 months, whoever owns the account", async () => {
    await finishWeek(0)
    await keepValid()
    const itemId = await myListing()
    await database.sql`UPDATE products SET website_url = 'https://www.acme.test/a' WHERE id = ${itemId}`
    const other = await insertUser(database.sql)
    await database.sql`
      INSERT INTO rewards (user_id, iso_year, iso_week, position, percent_off, status, site_key, used_at)
      VALUES (${other}, 2026, 40, 1, 10, 'used', 'acme.test', now() - interval '89 days')`
    const { id: rewardId } = (await held())!
    assert.equal((await buy({ itemId, rewardId })).status, 409)
    await database.sql`UPDATE rewards SET used_at = now() - interval '91 days' WHERE user_id = ${other}`
    assert.equal((await buy({ itemId, rewardId })).status, 200)
  })

  test("the webhook accepts a rewarded price, also from a reopened checkout", () => {
    const payment = {
      paymentType: "listing",
      tier: "premium",
      amount: 750,
      currency: "USD",
      metadata: JSON.stringify({ dodoProductId: TEST_PLAN_PRODUCT, rewardId: "3f0c6a4e-0f4d-4d3b-9d0e-3a5f2a1b7c11" }),
      dodoCheckoutSessionId: "sess",
    } as const
    const paid = {
      currency: "USD",
      product_cart: [{ product_id: TEST_PLAN_PRODUCT }],
      discount_id: "dsc",
      total_amount: 750,
    }
    assert.equal(getPaymentProblem({ ...paid, checkout_session_id: "sess" }, payment), null)
    assert.equal(getPaymentProblem({ ...paid, checkout_session_id: "other" }, payment), null)
    assert.match(getPaymentProblem({ ...paid, checkout_session_id: "other", total_amount: 100 }, payment) ?? "", /expected 750/)
    assert.match(
      getPaymentProblem({ ...paid, checkout_session_id: "other" }, { ...payment, metadata: JSON.stringify({ dodoProductId: TEST_PLAN_PRODUCT }) }) ?? "",
      /discount was used outside/
    )
  })

  test("an approved free launch works like one from a pack, and a rejection gives it back", async () => {
    await finishFourWeeks()
    await keepValid()
    const [pending] = await adminRewards.getPendingFreeLaunches()
    assert.equal(pending.comments.length, 12)
    assert.equal(await adminRewards.countPendingFreeLaunches(), 1)
    assert.equal(await packs.getLaunchPackBalance(userId), null)

    const rewardId = await approvePending()
    assert.equal(await adminRewards.decideFreeLaunch({ id: rewardId, decision: "decline", adminId: makerId }), false)
    const balance = (await packs.getLaunchPackBalance(userId))!
    assert.deepEqual([balance.left, balance.isReward], [1, true])
    assert.equal(await held(), null)

    const itemId = await myListing()
    const use = () => settle.applyPackLaunch({ packPaymentId: balance.nextPaymentId, userId, itemType: "product", itemId })
    await use()
    assert.equal((await readListing(database.sql, itemId)).tier, "premium")
    assert.equal(await packs.getLaunchPackBalance(userId), null)
    await assert.rejects(use(), /has been used|already on/)

    await submissions.updateSubmissionStatus({ itemType: "product", id: itemId, status: "rejected", reviewNote: "Not yet", reviewerId: makerId })
    assert.equal((await readListing(database.sql, itemId)).tier, "free")
    assert.equal((await packs.getLaunchPackBalance(userId))?.left, 1)
  })

  test("a declined free launch leaves the discount, and a second run earns 50% instead", async () => {
    await finishFourWeeks()
    await keepValid()
    const [{ id }] = await adminRewards.getPendingFreeLaunches()
    await adminRewards.decideFreeLaunch({ id, decision: "decline", adminId: makerId })
    assert.equal((await held())?.percentOff, 50)

    await database.sql`UPDATE rewards SET status = 'used' WHERE id = ${id}`
    for (const index of [4, 5, 6]) await finishWeek(index)
    assert.equal((await finishWeek(7)).earned, 50)
  })

  test("removing a comment cancels its week and the weeks built on it", async () => {
    const { firstCommentId } = await finishWeek(0)
    await finishWeek(1)
    const extra = await comment(inWeek(1))
    const kept = await adminComments.removeComment({ itemType: "product", id: extra.commentId, adminId: makerId })
    assert.equal(kept?.cancelledRewards, 0)

    const removed = await adminComments.removeComment({ itemType: "product", id: firstCommentId, adminId: makerId })
    assert.equal(removed?.cancelledRewards, 2)
    assert.equal(await held(inWeek(1)), null)
    assert.equal((await database.sql`SELECT 1 FROM product_comments WHERE id = ${firstCommentId}`).length, 0)
    assert.equal(await adminComments.removeComment({ itemType: "product", id: firstCommentId, adminId: makerId }), null)
    assert.equal((await comment(inWeek(0))).earnedPercent, 10)
  })

  test("removing a comment takes back an approved free launch that isn't used yet", async () => {
    await finishFourWeeks()
    const [{ comments }] = await adminRewards.getPendingFreeLaunches()
    await approvePending()
    await adminComments.removeComment({ itemType: comments[11].itemType, id: comments[11].id, adminId: makerId })
    assert.equal(await packs.getLaunchPackBalance(userId), null)
  })
})
