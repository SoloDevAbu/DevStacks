import test, { after, before, beforeEach, describe, mock } from "node:test"
import assert from "node:assert/strict"
import { createHmac, randomUUID } from "node:crypto"
import type { NextRequest } from "next/server"
import "next/dist/server/node-environment-baseline"
import {
  workAsyncStorage,
  type WorkStore,
} from "next/dist/server/app-render/work-async-storage.external"
import {
  SKIP_WITHOUT_DATABASE,
  TEST_AD_PRODUCT,
  TEST_PLAN_PRODUCT,
  createTestDatabase,
  insertAd,
  insertBlog,
  insertListing,
  insertPayment,
  insertUser,
  readAd,
  readListing,
  readPaymentStatus,
  readRefundsDue,
  withFailingLaunchUpdate,
} from "./helpers/test-database"
import { AD_BOOKING_DISCOUNT_IN_CENTS, AD_SLOTS_PER_WEEK } from "@/constants/ads"
import type { Tier } from "@/constants/plans"
import { shiftWeek, getCurrentWeek, getISOWeekRange } from "@/utils/iso-weeks"

type Settle = typeof import("@/db/queries/payments/settle-listing")
type Webhook = typeof import("@/app/api/webhook/dodo-payments/route")

const NOW = new Date("2026-12-22T10:00:00Z")
const FREE_WEEK = { year: 2027, week: 3 }
const PAID_WEEK = { year: 2027, week: 1 }

describe("listing settlement", { skip: SKIP_WITHOUT_DATABASE }, () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>
  let settle: Settle
  let webhook: Webhook
  let userId: string
  const errors: string[] = []
  const warnings: string[] = []
  // What Next.js would do with the request: cache tags to expire, and work queued by after().
  let expired: string[] = []
  let queued: Array<() => unknown> = []

  const inRequest = async <T>(work: () => Promise<T>): Promise<T> => {
    const store = {
      route: "/api/webhook/dodo-payments",
      incrementalCache: {},
      pendingRevalidatedTags: [] as Array<{ tag: string }>,
      afterContext: { after: (task: () => unknown) => queued.push(task) },
    }
    const result = await workAsyncStorage.run(store as unknown as WorkStore, work)
    expired = store.pendingRevalidatedTags.map(({ tag }) => tag)
    return result
  }
  const runQueuedWork = () =>
    inRequest(() => Promise.all(queued.splice(0).map((task) => task())))

  before(async () => {
    database = await createTestDatabase()
    settle = await import("@/db/queries/payments/settle-listing")
    // The Dodo adapter's ES module bundle reads __dirname, which Node defines only for CommonJS.
    Object.assign(globalThis, { __dirname: "." })
    webhook = await import("@/app/api/webhook/dodo-payments/route")
    mock.method(console, "error", (...args: unknown[]) => errors.push(args.join(" ")))
    mock.method(console, "warn", (...args: unknown[]) => warnings.push(args.join(" ")))
  })
  after(() => database?.drop())
  beforeEach(async () => {
    errors.length = 0
    warnings.length = 0
    queued = []
    await database.reset()
    userId = await insertUser(database.sql)
  })

  const run = (paymentId: string, now = NOW) =>
    settle.settleListingPayment({ paymentId, now })

  const send = async (type: string, data: Record<string, unknown>) => {
    const body = JSON.stringify({
      business_id: "bus",
      type,
      timestamp: new Date().toISOString(),
      data: { brand_id: "brand", business_id: "bus", created_at: new Date().toISOString(), ...data },
    })
    const id = `msg_${randomUUID()}`
    const timestamp = String(Math.floor(Date.now() / 1000))
    const key = Buffer.from(process.env.DODO_PAYMENTS_WEBHOOK_SECRET!.slice("whsec_".length), "base64")
    const signature = createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest("base64")
    const request = new Request("http://localhost/api/webhook/dodo-payments", {
      method: "POST",
      body,
      headers: {
        "webhook-id": id,
        "webhook-timestamp": timestamp,
        "webhook-signature": `v1,${signature}`,
      },
    })
    const response = await inRequest(() => webhook.POST(request as NextRequest))
    assert.equal(response.status, 200, await response.text())
  }

  const customer = { customer_id: "cus", email: "buyer@example.test", name: "Buyer" }
  const sendPayment = (
    outcome: "succeeded" | "failed",
    paymentId: string,
    extra: Record<string, unknown> = {}
  ) =>
    send(`payment.${outcome}`, {
      payload_type: "Payment",
      billing: { country: "US", city: null, state: null, street: null, zipcode: null },
      currency: "USD",
      customer,
      digital_products_delivered: false,
      disputes: [],
      is_update_payment_method: false,
      metadata: { paymentId },
      payment_id: `dodo_${paymentId}`,
      payment_provider: "stripe",
      checkout_session_id: `sess_${paymentId}`,
      product_cart: [{ product_id: TEST_PLAN_PRODUCT, quantity: 1 }],
      refunds: [],
      retry_attempt: 0,
      settlement_amount: 1500,
      settlement_currency: "USD",
      total_amount: 1500,
      ...extra,
    })
  const sendRefund = (
    paymentId: string,
    isPartial = false,
    extra: Record<string, unknown> = {}
  ) =>
    send("refund.succeeded", {
      payload_type: "Refund",
      customer,
      is_partial: isPartial,
      metadata: {},
      payment_id: `dodo_${paymentId}`,
      refund_id: "ref",
      status: "succeeded",
      amount: 500,
      currency: "USD",
      ...extra,
    })
  const discount = (type: "flat" | "percentage") => ({
    amount: 500,
    business_id: "bus",
    code: "LAUNCH",
    created_at: new Date().toISOString(),
    discount_id: `dsc_${type}`,
    metadata: {},
    position: 0,
    preserve_on_plan_change: false,
    restricted_to: [],
    times_used: 1,
    type,
  })

  const loggedAbout = (paymentId: string) =>
    errors.filter((line) => line.includes(paymentId))

  for (const itemType of ["product", "tool"] as const) {
    test(`moves a ${itemType} and its launch row to the paid week`, async () => {
      const itemId = await insertListing(database.sql, { userId, itemType, ...FREE_WEEK })
      const paymentId = await insertPayment(database.sql, { userId, itemType, itemId, requestedWeek: PAID_WEEK })

      const result = await run(paymentId)

      assert.equal(result.outcome, "applied")
      const { startDate, endDate } = getISOWeekRange(PAID_WEEK.year, PAID_WEEK.week)
      assert.deepEqual({ ...(await readListing(database.sql, itemId, itemType)) }, {
        tier: "premium",
        year: 2027,
        week: 1,
        date: startDate,
        launchTier: "premium",
        launchYear: 2027,
        launchWeek: 1,
        startDate,
        endDate,
        launchStatus: "scheduled",
      })
      assert.equal(await readPaymentStatus(database.sql, paymentId), "succeeded")
    })
  }

  test("an old payment without a requested week upgrades the plan and keeps the week", async () => {
    const itemId = await insertListing(database.sql, { userId, ...FREE_WEEK })
    await run(await insertPayment(database.sql, { userId, itemId }))
    const row = await readListing(database.sql, itemId)
    assert.deepEqual([row.tier, row.year, row.week], ["premium", 2027, 3])
  })

  test("the same success event twice, in sequence and at the same time, applies once", async () => {
    const itemId = await insertListing(database.sql, { userId, ...FREE_WEEK })
    const paymentId = await insertPayment(database.sql, { userId, itemId, requestedWeek: PAID_WEEK })

    const outcomes = (await Promise.all([run(paymentId), run(paymentId), run(paymentId)])).map((r) => r.outcome)
    assert.deepEqual(outcomes.sort(), ["applied", "not-open", "not-open"])

    // A replay after the maker's week changed must not move it back.
    await database.sql`UPDATE products SET launch_week = 5 WHERE id = ${itemId}`
    assert.equal((await run(paymentId)).outcome, "not-open")
    assert.equal((await readListing(database.sql, itemId)).week, 5)
  })

  test("an error halfway rolls back the claim, and the next delivery repairs it", async () => {
    const itemId = await insertListing(database.sql, { userId, ...FREE_WEEK })
    const paymentId = await insertPayment(database.sql, { userId, itemId, requestedWeek: PAID_WEEK })
    await withFailingLaunchUpdate(database.sql, async () => {
      await assert.rejects(run(paymentId))
      assert.equal(await readPaymentStatus(database.sql, paymentId), "pending")
      const row = await readListing(database.sql, itemId)
      assert.deepEqual([row.tier, row.week], ["free", 3])
    })

    assert.equal((await run(paymentId)).outcome, "applied")
    const row = await readListing(database.sql, itemId)
    assert.deepEqual([row.tier, row.week, row.launchWeek], ["premium", 1, 1])
  })

  test("a paid week that already started moves to the next Monday, across the new year", async () => {
    const requestedWeek = { year: 2026, week: 53 }
    const itemId = await insertListing(database.sql, { userId, ...FREE_WEEK })
    const paymentId = await insertPayment(database.sql, { userId, itemId, requestedWeek })

    await run(paymentId, new Date("2026-12-28T00:00:00Z"))

    const row = await readListing(database.sql, itemId)
    assert.deepEqual([row.year, row.week, row.launchYear, row.launchWeek], [2027, 1, 2027, 1])
  })

  test("without a requested week, only an unapproved listing leaves a week that has started", async () => {
    const started = { year: 2026, week: 51 }
    const waiting = await insertListing(database.sql, { userId, ...started })
    const live = await insertListing(database.sql, { userId, ...started, status: "approved" })
    for (const itemId of [waiting, live]) {
      await run(await insertPayment(database.sql, { userId, itemId }))
    }

    const [waitingRow, liveRow] = [await readListing(database.sql, waiting), await readListing(database.sql, live)]
    const next = shiftWeek(getCurrentWeek(NOW).year, getCurrentWeek(NOW).week, 1)
    assert.deepEqual(
      [waitingRow.tier, waitingRow.year, waitingRow.week, waitingRow.launchWeek],
      ["premium", next.year, next.week, next.week]
    )
    assert.deepEqual([liveRow.tier, liveRow.year, liveRow.week], ["premium", 2026, 51])
  })

  test("a public listing gets the plan but never moves; an unapproved one still moves", async () => {
    const started = { year: 2026, week: 50 }
    const live = await insertListing(database.sql, { userId, ...started, status: "approved" })
    const waiting = await insertListing(database.sql, { userId, ...started })
    for (const itemId of [live, waiting]) {
      await run(await insertPayment(database.sql, { userId, itemId, requestedWeek: PAID_WEEK }))
    }
    const [liveRow, waitingRow] = [await readListing(database.sql, live), await readListing(database.sql, waiting)]
    assert.deepEqual([liveRow.tier, liveRow.year, liveRow.week], ["premium", 2026, 50])
    assert.deepEqual([waitingRow.tier, waitingRow.year, waitingRow.week], ["premium", 2027, 1])
  })

  test("Premium arriving after Premium+ keeps the higher plan and the newer week", async () => {
    const itemId = await insertListing(database.sql, { userId, ...FREE_WEEK })
    const premium = await insertPayment(database.sql, {
      userId, itemId, requestedWeek: { year: 2027, week: 2 }, createdAt: new Date("2026-12-20T10:00:00Z"),
    })
    const plus = await insertPayment(database.sql, {
      userId, itemId, tier: "premium+", requestedWeek: PAID_WEEK, createdAt: new Date("2026-12-21T10:00:00Z"),
    })

    await run(plus)
    const late = await run(premium)

    assert.equal(late.refundDue?.kind, "check")
    const row = await readListing(database.sql, itemId)
    assert.deepEqual([row.tier, row.launchTier, row.week, row.launchWeek], ["premium+", "premium+", 1, 1])
  })

  test("moves a scheduled blog with its listing but never touches a draft", async () => {
    const oldDate = getISOWeekRange(FREE_WEEK.year, FREE_WEEK.week).startDate
    const newDate = getISOWeekRange(PAID_WEEK.year, PAID_WEEK.week).startDate
    const cases = [
      { status: "scheduled", generationStatus: "completed", moves: true },
      { status: "draft", generationStatus: "completed", moves: false },
      { status: "archived", generationStatus: "completed", moves: false },
      { status: "scheduled", generationStatus: "generating", moves: false },
    ]
    for (const { status, generationStatus, moves } of cases) {
      const productId = await insertListing(database.sql, { userId, ...FREE_WEEK, status: "approved" })
      const blogId = await insertBlog(database.sql, { productId, status, generationStatus, publishedAt: oldDate })
      const [before] = await database.sql`SELECT * FROM blogs WHERE id = ${blogId}`
      await run(await insertPayment(database.sql, { userId, itemId: productId, requestedWeek: PAID_WEEK }))

      const [blog] = await database.sql`SELECT * FROM blogs WHERE id = ${blogId}`
      assert.equal((await readListing(database.sql, productId)).week, 1)
      if (moves) {
        assert.deepEqual([blog.status, blog.published_at], ["scheduled", newDate])
      } else {
        assert.deepEqual({ ...blog }, { ...before })
      }
    }
  })

  test("an upgrade to Premium+ holds a story that isn't live yet, and only then", async () => {
    const past = new Date("2026-12-01T00:00:00Z")
    const future = getISOWeekRange(FREE_WEEK.year, FREE_WEEK.week).startDate
    const cases = [
      { from: "premium", to: "premium+", status: "scheduled", publishedAt: future, expected: "draft" },
      { from: "free", to: "premium+", status: "scheduled", publishedAt: future, expected: "draft" },
      { from: "premium", to: "premium+", status: "scheduled", publishedAt: past, expected: "scheduled" },
      { from: "premium", to: "premium+", status: "published", publishedAt: past, expected: "published" },
      { from: "premium", to: "premium+", status: "archived", publishedAt: future, expected: "archived" },
      { from: "free", to: "premium", status: "scheduled", publishedAt: future, expected: "scheduled" },
      { from: "premium+", to: "premium+", status: "scheduled", publishedAt: future, expected: "scheduled" },
    ] as const
    const { applyListingBonusTier } = settle
    const { db } = await import("@/db")

    for (const { from, to, status, publishedAt, expected } of cases) {
      for (const source of ["listing", "ad"]) {
        const itemId = await insertListing(database.sql, { userId, ...FREE_WEEK, tier: from })
        const blogId = await insertBlog(database.sql, { productId: itemId, status, publishedAt })
        if (source === "listing") await run(await insertPayment(database.sql, { userId, itemId, tier: to }))
        else await applyListingBonusTier(db, { itemType: "product", itemId, tier: to })
        const [blog] = await database.sql`SELECT status FROM blogs WHERE id = ${blogId}`
        assert.equal(blog.status, expected, `${source}: ${from} to ${to}, ${status}`)
      }
    }
  })

  test("a deleted listing records the payment and changes nothing else", async () => {
    const itemId = await insertListing(database.sql, { userId, ...FREE_WEEK })
    await database.sql`UPDATE products SET is_deleted = true WHERE id = ${itemId}`
    const paymentId = await insertPayment(database.sql, { userId, itemId, requestedWeek: PAID_WEEK })
    assert.equal((await run(paymentId)).outcome, "listing-unavailable")
    assert.match((await readRefundsDue(database.sql, paymentId))[0].reason, /listing was deleted/)
    assert.equal(await readPaymentStatus(database.sql, paymentId), "succeeded")
    assert.equal((await readListing(database.sql, itemId)).tier, "free")
  })

  describe("webhook route", () => {
    const future = (weeks: number) => {
      const { year, week } = getCurrentWeek()
      return shiftWeek(year, week, weeks)
    }
    const setup = async (overrides: Partial<Parameters<typeof insertPayment>[1]> = {}) => {
      const itemId = await insertListing(database.sql, { userId, ...future(4) })
      const paymentId = await insertPayment(database.sql, { userId, itemId, requestedWeek: future(2), ...overrides })
      return { itemId, paymentId }
    }

    test("a failed attempt followed by a success is applied, and a late failure cannot undo it", async () => {
      const { itemId, paymentId } = await setup()
      await sendPayment("failed", paymentId, { payment_id: "dodo_declined" })
      assert.equal(await readPaymentStatus(database.sql, paymentId), "failed")

      await sendPayment("succeeded", paymentId)
      await sendPayment("failed", paymentId, { payment_id: "dodo_declined" })

      assert.equal(await readPaymentStatus(database.sql, paymentId), "succeeded")
      const row = await readListing(database.sql, itemId)
      assert.deepEqual([row.tier, row.week], ["premium", future(2).week])
    })

    test("an unexplained low amount is rejected, but a discounted sale is honoured", async () => {
      const low = await setup()
      await sendPayment("succeeded", low.paymentId, { total_amount: 100 })
      assert.equal(await readPaymentStatus(database.sql, low.paymentId), "failed")
      assert.equal((await readListing(database.sql, low.itemId)).tier, "free")
      assert.equal(loggedAbout(low.paymentId).length, 1)

      const discounted = [
        { total_amount: 1200, discount_id: "dsc_1" },
        { total_amount: 1000, discounts: [discount("flat")] },
        { total_amount: 1425, discounts: [discount("percentage")] },
        { total_amount: 0, discounts: [discount("percentage"), discount("flat")] },
      ]
      for (const extra of discounted) {
        const { itemId, paymentId } = await setup()
        await sendPayment("succeeded", paymentId, extra)
        assert.equal((await readListing(database.sql, itemId)).tier, "premium")
      }
    })

    test("a low amount cannot undo a settled payment", async () => {
      const { itemId, paymentId } = await setup()
      await sendPayment("succeeded", paymentId)
      await sendPayment("succeeded", paymentId, { total_amount: 1 })
      assert.equal(await readPaymentStatus(database.sql, paymentId), "succeeded")
      assert.equal((await readListing(database.sql, itemId)).tier, "premium")
    })

    test("unknown payments, duplicate plans and second charges are logged with the payment id", async () => {
      const unknown = randomUUID()
      await sendPayment("succeeded", unknown)
      assert.equal(loggedAbout(unknown).length, 1)

      const { itemId, paymentId } = await setup()
      await sendPayment("succeeded", paymentId)
      await sendPayment("succeeded", paymentId, { payment_id: "dodo_second" })
      assert.match(loggedAbout(paymentId).at(-1)!, /Refund charge dodo_second.*duplicate charge/)

      const again = await insertPayment(database.sql, { userId, itemId })
      await sendPayment("succeeded", again)
      assert.match(loggedAbout(again)[0], /Check whether to refund.*duplicate payment/)
      assert.equal((await readRefundsDue(database.sql, again))[0].kind, "check")

      const rejected = await setup()
      await database.sql`UPDATE products SET status = 'rejected' WHERE id = ${rejected.itemId}`
      await sendPayment("succeeded", rejected.paymentId)
      const [due] = await readRefundsDue(database.sql, rejected.paymentId)
      assert.deepEqual([due.kind, due.reason], ["check", "the listing was rejected"])
    })

    test("a full-price payment from a cart recovery email is applied", async () => {
      const recovered = { checkout_session_id: "sess_recovery", payment_id: "dodo_recovery" }
      const { itemId, paymentId } = await setup()
      await sendPayment("failed", paymentId)
      await sendPayment("succeeded", paymentId, recovered)
      assert.equal(await readPaymentStatus(database.sql, paymentId), "succeeded")
      assert.equal((await readListing(database.sql, itemId)).tier, "premium")
      // Tax added on top of the price, then tax included in it.
      for (const amounts of [{ total_amount: 1770, tax: 270 }, { total_amount: 1500, tax: 229 }]) {
        const taxed = await setup()
        await sendPayment("succeeded", taxed.paymentId, { ...amounts, ...recovered, payment_id: `dodo_${amounts.tax}` })
        assert.equal((await readListing(database.sql, taxed.itemId)).tier, "premium")
      }
      assert.deepEqual(errors, [])

      for (const extra of [
        { total_amount: 1499 },
        { total_amount: 1534, tax: 234 },
        // Tax lifts the total back to the full price, but a code was still used.
        { total_amount: 1500, discounts: [discount("flat")] },
        { currency: "INR", total_amount: 150000 },
        { product_cart: [{ product_id: "prod_cheap", quantity: 1 }] },
        { product_cart: null },
      ]) {
        const refused = await setup()
        await sendPayment("succeeded", refused.paymentId, { ...recovered, ...extra })
        assert.equal(await readPaymentStatus(database.sql, refused.paymentId), "pending")
        assert.equal((await readListing(database.sql, refused.itemId)).tier, "free")
        assert.equal(loggedAbout(refused.paymentId).length, 1)
      }
    })

    test("a charge from outside our checkout session applies nothing and leaves the payment open", async () => {
      const { itemId, paymentId } = await setup()
      for (const checkout_session_id of ["sess_other", null]) {
        await sendPayment("succeeded", paymentId, {
          payment_id: "dodo_static_link",
          checkout_session_id,
          discounts: [discount("percentage")],
        })
        await sendPayment("failed", paymentId, { payment_id: "dodo_static_link", checkout_session_id })
      }
      await sendRefund(paymentId, false, { payment_id: "dodo_static_link", metadata: { paymentId } })
      assert.equal(await readPaymentStatus(database.sql, paymentId), "pending")
      assert.equal((await readListing(database.sql, itemId)).tier, "free")
      assert.equal(loggedAbout(paymentId).length, 2)

      await sendPayment("succeeded", paymentId)
      assert.equal((await readListing(database.sql, itemId)).tier, "premium")
    })

    test("the wrong product or currency is refused, even with a discount", async () => {
      for (const extra of [
        { product_cart: [{ product_id: "prod_cheap", quantity: 1 }] },
        { currency: "INR", total_amount: 150000 },
      ]) {
        const { itemId, paymentId } = await setup()
        await sendPayment("succeeded", paymentId, { ...extra, discounts: [discount("percentage")] })
        assert.equal(await readPaymentStatus(database.sql, paymentId), "failed")
        assert.equal((await readListing(database.sql, itemId)).tier, "free")
        assert.equal(loggedAbout(paymentId).length, 1)
      }
    })

    test("a payment whose session id was never saved needs the right product at full price", async () => {
      const paid = await setup({ sessionId: null, status: "failed" })
      await sendPayment("succeeded", paid.paymentId)
      assert.equal((await readListing(database.sql, paid.itemId)).tier, "premium")

      for (const extra of [
        { total_amount: 1000, discounts: [discount("flat")] },
        { product_cart: null },
      ]) {
        const { itemId, paymentId } = await setup({ sessionId: null })
        await sendPayment("succeeded", paymentId, extra)
        assert.equal((await readListing(database.sql, itemId)).tier, "free")
      }
    })

    test("caches refresh on payment, again once the launch profile exists, and on refund", async () => {
      const categoryTag = "_N_T_/products/category/[slug]/page"
      const { itemId, paymentId } = await setup()
      await database.sql`UPDATE products SET status = 'approved' WHERE id = ${itemId}`
      const blogId = await insertBlog(database.sql, { productId: itemId, status: "scheduled", publishedAt: new Date() })
      const listingTag = `_N_T_/products/item-${itemId}`

      await sendPayment("succeeded", paymentId)
      for (const tag of [listingTag, categoryTag]) assert.ok(expired.includes(tag), tag)
      assert.equal(queued.length, 1)

      await runQueuedWork()
      for (const tag of [listingTag, `_N_T_/blog/blog-${blogId}`]) assert.ok(expired.includes(tag), tag)

      await sendRefund(paymentId)
      for (const tag of [listingTag, categoryTag]) assert.ok(expired.includes(tag), tag)
      assert.deepEqual(errors, [])
    })

    test("paying for an approved listing that is still waiting sends one confirmation", async () => {
      const templates: string[] = []
      Object.assign(process.env, { RESEND_API_KEY: "test", EMAIL_FROM: "test@example.test" })
      const fetched = mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
        templates.push(JSON.parse(String(init.body)).template.id)
        return new Response("{}")
      })
      try {
        const { year, week: thisWeek } = getCurrentWeek()
        for (const [status, week, expected] of [
          ["approved", shiftWeek(year, thisWeek, 6), ["paid-launch-confirmed"]],
          ["pending", shiftWeek(year, thisWeek, 6), ["submission-received"]],
          ["approved", shiftWeek(year, thisWeek, -1), []],
          ["rejected", shiftWeek(year, thisWeek, 6), []],
        ] as const) {
          const itemId = await insertListing(database.sql, { userId, year: week.year, week: week.week, status })
          const paymentId = await insertPayment(database.sql, { userId, itemId })
          await sendPayment("succeeded", paymentId)
          await sendPayment("succeeded", paymentId)
          await runQueuedWork()
          assert.deepEqual(templates.splice(0), expected, `${status}, week ${week.week}`)
        }
      } finally {
        fetched.mock.restore()
        Object.assign(process.env, { RESEND_API_KEY: "", EMAIL_FROM: "" })
      }
    })

    test("refunding a second charge keeps the plan the first one paid for", async () => {
      const { itemId, paymentId } = await setup()
      await sendPayment("succeeded", paymentId)
      await sendPayment("succeeded", paymentId, { payment_id: "dodo_second" })
      await sendRefund(paymentId, false, { payment_id: "dodo_second", metadata: { paymentId } })
      assert.equal(await readPaymentStatus(database.sql, paymentId), "succeeded")
      assert.equal((await readListing(database.sql, itemId)).tier, "premium")
    })

    const setupAd = async (tier: Tier, tierBonus: Tier) => {
      const productId = await insertListing(database.sql, { userId, ...future(4), tier })
      const adId = await insertAd(database.sql, { userId, productId, tierBonus })
      const paymentId = await insertPayment(database.sql, { userId, itemId: productId, adId, tier: tierBonus })
      return { productId, adId, paymentId }
    }
    const adEvent = { product_cart: [{ product_id: TEST_AD_PRODUCT, quantity: 4 }] }

    test("an ad's plan bonus raises a listing but never lowers it", async () => {
      const higher = await setupAd("premium+", "premium")
      await sendPayment("succeeded", higher.paymentId, adEvent)
      const kept = await readListing(database.sql, higher.productId)
      assert.deepEqual([kept.tier, kept.launchTier], ["premium+", "premium+"])
      assert.deepEqual(await readAd(database.sql, higher.adId), { status: "active", weeks: ["active"] })

      const lower = await setupAd("free", "premium")
      await sendPayment("succeeded", lower.paymentId, adEvent)
      const raised = await readListing(database.sql, lower.productId)
      assert.deepEqual([raised.tier, raised.launchTier, raised.week], ["premium", "premium", future(4).week])
    })

    test("an ad whose first card was declined goes live when the second one works", async () => {
      const { productId, adId, paymentId } = await setupAd("free", "premium")
      const declined = { ...adEvent, payment_id: "dodo_declined" }
      await sendPayment("failed", paymentId, declined)
      assert.deepEqual(await readAd(database.sql, adId), { status: "paused", weeks: ["expired"] })

      await database.sql`UPDATE ads SET status = 'pending_payment' WHERE id = ${adId}`
      await sendPayment("failed", paymentId, declined)
      assert.equal((await readAd(database.sql, adId)).status, "paused")

      await sendPayment("succeeded", paymentId, adEvent)
      await sendPayment("succeeded", paymentId, adEvent)
      await sendPayment("failed", paymentId, declined)
      assert.deepEqual(await readAd(database.sql, adId), { status: "active", weeks: ["active"] })
      assert.equal(await readPaymentStatus(database.sql, paymentId), "succeeded")
      assert.equal((await readListing(database.sql, productId)).tier, "premium")
      assert.deepEqual(errors, [])

      await sendPayment("succeeded", paymentId, { ...adEvent, payment_id: "dodo_second" })
      assert.match(loggedAbout(paymentId)[0], /Refund charge dodo_second.*duplicate charge/)
      await sendRefund(paymentId, false, { payment_id: "dodo_second", metadata: { paymentId } })
      assert.equal((await readAd(database.sql, adId)).status, "active")
    })

    test("a paid ad with a sold-out week stays off, is logged for a refund and gives no plan", async () => {
      const { productId, adId, paymentId } = await setupAd("free", "premium")
      for (let i = 0; i < AD_SLOTS_PER_WEEK; i++) {
        await insertAd(database.sql, { userId, productId, status: "active" })
      }
      await sendPayment("succeeded", paymentId, adEvent)

      assert.deepEqual(await readAd(database.sql, adId), { status: "paused", weeks: ["expired"] })
      assert.equal((await readListing(database.sql, productId)).tier, "free")
      assert.match(loggedAbout(paymentId)[0], /Refund charge.*week 10 of 2027 has no free slot left/)

      await sendRefund(paymentId)
      assert.equal(await readPaymentStatus(database.sql, paymentId), "refunded")
    })

    // A claimed catalog listing has its plan without a payment.
    test("refunding an ad that was never activated leaves the listing's plan alone", async () => {
      const { productId, paymentId } = await setupAd("premium", "premium")
      for (let i = 0; i < AD_SLOTS_PER_WEEK; i++) {
        await insertAd(database.sql, { userId, productId, status: "active" })
      }
      await sendPayment("succeeded", paymentId, adEvent)
      await sendRefund(paymentId)

      assert.equal(await readPaymentStatus(database.sql, paymentId), "refunded")
      const row = await readListing(database.sql, productId)
      assert.deepEqual([row.tier, row.launchTier], ["premium", "premium"])
    })

    test("a refund takes back only the plan its own payment added", async () => {
      const { productId, paymentId } = await setupAd("premium", "premium+")
      await sendPayment("succeeded", paymentId, adEvent)
      assert.equal((await readListing(database.sql, productId)).tier, "premium+")
      await sendRefund(paymentId)
      assert.equal((await readListing(database.sql, productId)).tier, "premium")
    })

    test("an ad that was never activated can't keep a plan another refund takes back", async () => {
      const { itemId, paymentId } = await setup()
      await sendPayment("succeeded", paymentId)
      for (let i = 0; i < AD_SLOTS_PER_WEEK; i++) {
        await insertAd(database.sql, { userId, productId: itemId, status: "active" })
      }
      const adId = await insertAd(database.sql, { userId, productId: itemId, tierBonus: "premium" })
      const adPayment = await insertPayment(database.sql, { userId, itemId, adId, tier: "premium" })
      await sendPayment("succeeded", adPayment, adEvent)

      await sendRefund(paymentId)
      assert.equal((await readListing(database.sql, itemId)).tier, "free")
    })

    const setupDiscountedAd = async (tierBonus: Tier) => {
      const { itemId, paymentId } = await setup()
      await sendPayment("succeeded", paymentId)
      const discount = AD_BOOKING_DISCOUNT_IN_CENTS.HAS_PREMIUM
      const adId = await insertAd(database.sql, { userId, productId: itemId, tierBonus, discount })
      const adPayment = await insertPayment(database.sql, { userId, itemId, adId, tier: tierBonus })
      const readTier = async () => (await readListing(database.sql, itemId)).tier
      return { paymentId, adPayment, readTier }
    }

    test("an ad discounted for the plan a listing has doesn't keep that plan after its refund", async () => {
      const first = await setupDiscountedAd("premium")
      await sendPayment("succeeded", first.adPayment, adEvent)
      await sendRefund(first.paymentId)
      assert.equal(await first.readTier(), "free")
      await sendRefund(first.adPayment)
      assert.equal(await first.readTier(), "free")

      const second = await setupDiscountedAd("premium")
      await sendPayment("succeeded", second.adPayment, adEvent)
      await sendRefund(second.adPayment)
      assert.equal(await second.readTier(), "premium")
      await sendRefund(second.paymentId)
      assert.equal(await second.readTier(), "free")
    })

    test("a discounted ad that raised the plan keeps what it raised", async () => {
      const { paymentId, adPayment, readTier } = await setupDiscountedAd("premium+")
      await sendPayment("succeeded", adPayment, adEvent)
      await sendRefund(paymentId)
      assert.equal(await readTier(), "premium+")
      await sendRefund(adPayment)
      assert.equal(await readTier(), "free")
    })

    test("a $19 Premium+ checkout from before the price change still gives the plan", async () => {
      process.env.DODO_PRODUCT_PREMIUM_PLUS_LISTING_29 = "prod_plus_29"
      const charge = { total_amount: 1900, product_cart: [{ product_id: "prod_plus_19", quantity: 1 }] }
      for (const metadata of [{ tier: "premium+", dodoProductId: "prod_plus_19" }, { tier: "premium+" }]) {
        const itemId = await insertListing(database.sql, { userId, ...future(4) })
        const paymentId = await insertPayment(database.sql, { userId, itemId, tier: "premium+", amount: 1900 })
        await database.sql`UPDATE payments SET metadata = ${JSON.stringify(metadata)} WHERE id = ${paymentId}`
        await sendPayment("succeeded", paymentId, charge)
        assert.equal((await readListing(database.sql, itemId)).tier, "premium+")
        assert.deepEqual(await readRefundsDue(database.sql, paymentId), [])
      }
    })

    test("a Premium+ credit bought at $19 still launches a listing on Premium+", async () => {
      const { createProduct } = await import("@/db/queries/products/create")
      const credit = await insertPayment(database.sql, { userId, tier: "premium+", amount: 1900, status: "succeeded" })
      const { tier } = await createProduct({
        name: "Prepaid",
        tagline: "A useful tagline",
        description: "A useful description",
        websiteUrl: "https://prepaid.example.test",
        submitterId: userId,
        paymentId: credit,
      })
      assert.equal(tier, "premium+")
    })

    test("a replaced ad checkout that is paid anyway is logged for a refund", async () => {
      const { adId, paymentId } = await setupAd("free", "premium")
      await database.sql`UPDATE payments SET status = 'cancelled' WHERE id = ${paymentId}`
      await sendPayment("succeeded", paymentId, adEvent)
      assert.match(loggedAbout(paymentId)[0], /Refund charge.*was cancelled before it was paid/)
      assert.notEqual((await readAd(database.sql, adId)).status, "active")
    })

    test("every charge that bought nothing stays marked until its own refund arrives", async () => {
      const { getAdminPayments } = await import("@/db/queries/admin/payments")
      const marked = async () => {
        const { rows, refundDueTotal } = await getAdminPayments({ isRefundDue: true })
        assert.equal(rows.length, refundDueTotal)
        return new Map(rows.map((row) => [row.id, row.refundsDue.map(({ chargeId }) => chargeId)]))
      }

      const low = await setup()
      await sendPayment("succeeded", low.paymentId, { total_amount: 100, payment_id: "dodo_low" })
      const link = await setup()
      const fromLink = { checkout_session_id: "sess_other", total_amount: 100, payment_id: "dodo_link" }
      await sendPayment("succeeded", link.paymentId, fromLink)
      const cancelled = await setupAd("free", "premium")
      await database.sql`UPDATE payments SET status = 'cancelled' WHERE id = ${cancelled.paymentId}`
      await sendPayment("succeeded", cancelled.paymentId, { ...adEvent, payment_id: "dodo_cancelled" })
      const twice = await setup()
      await sendPayment("succeeded", twice.paymentId)
      for (const payment_id of ["dodo_2", "dodo_3", "dodo_2"]) await sendPayment("succeeded", twice.paymentId, { payment_id })

      assert.deepEqual(await marked(), new Map([
        [low.paymentId, ["dodo_low"]],
        [link.paymentId, ["dodo_link"]],
        [cancelled.paymentId, ["dodo_cancelled"]],
        [twice.paymentId, ["dodo_3", "dodo_2"]],
      ]))

      // Dodo's refund event names the charge, not our payment.
      await sendRefund(twice.paymentId, true, { payment_id: "dodo_2" })
      assert.equal((await marked()).get(twice.paymentId)?.length, 2)
      for (const payment_id of ["dodo_low", "dodo_link", "dodo_cancelled", "dodo_2"]) {
        await sendRefund(twice.paymentId, false, { payment_id })
      }
      assert.deepEqual(await marked(), new Map([[twice.paymentId, ["dodo_3"]]]))

      await sendPayment("succeeded", twice.paymentId, { payment_id: "dodo_2" })
      await sendPayment("succeeded", link.paymentId, fromLink)
      assert.deepEqual(await marked(), new Map([[twice.paymentId, ["dodo_3"]]]))

      assert.equal((await readListing(database.sql, twice.itemId)).tier, "premium")
      await sendPayment("succeeded", link.paymentId)
      const row = await readListing(database.sql, link.itemId)
      assert.deepEqual([row.tier, row.week], ["premium", future(2).week])
    })

    test("a refund falls back to the best plan still paid for, then to free, and keeps the week", async () => {
      const { itemId, paymentId } = await setup()
      const plus = await insertPayment(database.sql, { userId, itemId, tier: "premium+", amount: 1500 })
      await sendPayment("succeeded", paymentId)
      await sendPayment("succeeded", plus)
      assert.equal((await readListing(database.sql, itemId)).tier, "premium+")

      await sendRefund(plus, true)
      assert.ok(warnings.some((line) => line.includes("500") && line.includes(plus)))
      assert.equal((await readListing(database.sql, itemId)).tier, "premium+")

      await sendRefund(plus)
      let row = await readListing(database.sql, itemId)
      assert.deepEqual([row.tier, row.launchTier, row.week], ["premium", "premium", future(2).week])

      await sendRefund(paymentId)
      await sendRefund(paymentId)
      row = await readListing(database.sql, itemId)
      assert.deepEqual([row.tier, row.launchTier, row.week], ["free", "free", future(2).week])
      assert.equal(await readPaymentStatus(database.sql, plus), "refunded")
    })
  })
})
