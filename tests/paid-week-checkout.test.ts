import test, { after, before, beforeEach, describe, mock } from "node:test"
import assert from "node:assert/strict"
import { NextRequest } from "next/server"
import {
  SKIP_WITHOUT_DATABASE,
  TEST_AD_PRODUCT,
  createTestDatabase,
  insertListing,
  insertPayment,
  insertUser,
  readListing,
} from "./helpers/test-database"
import { AD_MAX_WEEKS_PER_PRODUCT, AD_PLACEMENT } from "@/constants/ads"
import { MAX_FREE_LAUNCHES_PER_WEEK } from "@/constants/launches"
import { buildListingCheckout } from "@/utils/submit/listing-checkout"
import { parseRequestedWeek } from "@/utils/payments/requested-week"
import { getCurrentWeek, getUpcomingLaunchWeeks, shiftWeek } from "@/utils/iso-weeks"

interface ProviderCall {
  url: string
  headers: Record<string, string>
  body: { return_url?: string; product_cart?: unknown }
}

describe("listing checkout and confirmation email", { skip: SKIP_WITHOUT_DATABASE }, () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>
  let checkout: typeof import("@/app/api/checkout/route")
  let userId: string
  const calls: ProviderCall[] = []

  const current = getCurrentWeek()
  const [, target] = getUpcomingLaunchWeeks()
  const chosen = { launchYear: target.isoYear, launchWeek: target.isoWeek }

  before(async () => {
    database = await createTestDatabase()
    Object.assign(process.env, {
      BETTER_AUTH_SECRET: "test-only-secret-that-is-long-enough-000",
      BETTER_AUTH_URL: "http://localhost:3000",
      DODO_PAYMENTS_API_KEY: "test-only",
      DODO_PAYMENTS_ENVIRONMENT: "test_mode",
      DODO_PRODUCT_PREMIUM_LISTING: "prod_premium",
      DODO_PRODUCT_SIDEBAR_AD_WEEKLY: "prod_sidebar_ad",
      DODO_PRODUCT_PREMIUM_PLUS_LISTING: "prod_plus_old",
      DODO_PRODUCT_PREMIUM_PLUS_LISTING_29: "prod_plus_29",
    })
    // No request leaves this machine: Dodo and Resend are both answered here.
    mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
      calls.push({
        url: String(url),
        headers: init.headers as Record<string, string>,
        body: JSON.parse(String(init.body)),
      })
      return Response.json({ checkout_url: "https://pay.example.test", session_id: "sess" })
    })
    const { auth } = await import("@/lib/auth")
    mock.method(auth.api, "getSession", async () => ({
      user: { id: userId, email: "maker@example.test", name: "Maker" },
    }))
    checkout = await import("@/app/api/checkout/route")
  })
  after(() => database?.drop())
  beforeEach(async () => {
    calls.length = 0
    await database.reset()
    userId = await insertUser(database.sql)
  })

  const post = async (body: Record<string, unknown>) => {
    const response = await checkout.POST(
      new NextRequest("http://localhost:3000/api/checkout", {
        method: "POST",
        body: JSON.stringify({ paymentType: "listing", itemType: "product", tier: "premium", ...body }),
      })
    )
    return { status: response.status, body: await response.json() }
  }
  const readPayments = () => database.sql`SELECT metadata, status FROM payments`
  const returnParams = () => new URL(calls[0].body.return_url!).searchParams

  test("stores the chosen week and returns the buyer with plan and week intact", async () => {
    const itemId = await insertListing(database.sql, { userId, ...shiftWeek(current.year, current.week, 1) })
    const result = await post({ itemId, tier: "premium+", returnToSubmit: true, ...chosen })

    assert.equal(result.status, 200, JSON.stringify(result.body))
    const [payment] = await readPayments()
    assert.deepEqual(parseRequestedWeek(payment.metadata), { year: target.isoYear, week: target.isoWeek })
    assert.equal(returnParams().get("launchedTier"), "premium+")
    assert.equal(returnParams().get("launchedWeek"), `${target.isoYear}-${target.isoWeek}`)
  })

  test("Premium+ is sold at $29 with the new product, also when upgrading from Premium", async () => {
    for (const from of ["free", "premium"] as const) {
      const itemId = await insertListing(database.sql, { userId, ...shiftWeek(current.year, current.week, 1), tier: from })
      calls.length = 0
      assert.equal((await post({ itemId, tier: "premium+" })).status, 200)
      const [payment] = await database.sql`SELECT amount, metadata FROM payments WHERE product_id = ${itemId}`
      assert.equal(payment.amount, 2900)
      assert.equal(JSON.parse(payment.metadata).dodoProductId, "prod_plus_29")
      assert.deepEqual(calls[0].body.product_cart, [{ product_id: "prod_plus_29", quantity: 1, amount: 2900 }])
    }
  })

  test("a missing $29 product stops Premium+ before a payment is stored, and Premium still sells", async () => {
    delete process.env.DODO_PRODUCT_PREMIUM_PLUS_LISTING_29
    try {
      const itemId = await insertListing(database.sql, { userId, ...shiftWeek(current.year, current.week, 1) })
      assert.equal((await post({ itemId, tier: "premium+" })).status, 503)
      assert.equal((await readPayments()).length, 0)
      assert.equal(calls.length, 0)
      assert.equal((await post({ itemId, tier: "premium" })).status, 200)
    } finally {
      process.env.DODO_PRODUCT_PREMIUM_PLUS_LISTING_29 = "prod_plus_29"
    }
  })

  test("a paid 6-week booking raises the listing to Premium from the feed and Premium+ from the sidebar", async () => {
    const { settleAdPayment } = await import("@/db/queries/payments/settle-ad")
    const selectedWeeks = getUpcomingLaunchWeeks(undefined, AD_MAX_WEEKS_PER_PRODUCT).map(({ isoYear, isoWeek }) => ({ isoYear, isoWeek }))
    const cases = [
      { placement: AD_PLACEMENT.FEED, from: "free", tier: "premium", amount: 5400 },
      { placement: AD_PLACEMENT.SIDEBAR, from: "free", tier: "premium+", amount: 9000 },
      { placement: AD_PLACEMENT.FEED, from: "premium+", tier: "premium+", amount: 3900 },
    ] as const

    for (const { placement, from, tier, amount } of cases) {
      const productId = await insertListing(database.sql, { userId, ...current, tier: from, status: "approved" })
      const result = await post({ paymentType: "ad", itemType: undefined, tier: undefined, placement, productId, selectedWeeks })
      assert.equal(result.status, 200, JSON.stringify(result.body))
      const [payment] = await database.sql`SELECT id, amount FROM payments WHERE product_id = ${productId}`
      assert.equal(payment.amount, amount)
      assert.equal((await settleAdPayment({ paymentId: payment.id })).outcome, "applied")
      assert.equal((await readListing(database.sql, productId)).tier, tier)
    }
  })

  test("the form's checkout request books an unpaid listing into a week without free spots", async () => {
    const wantedWeek = { year: target.isoYear, week: target.isoWeek }
    for (let i = 0; i < MAX_FREE_LAUNCHES_PER_WEEK; i++) {
      await insertListing(database.sql, { userId, ...wantedWeek })
    }
    const { createProduct } = await import("@/db/queries/products/create")
    const { settleListingPayment } = await import("@/db/queries/payments/settle-listing")
    const parked = await createProduct({
      name: "Parked",
      tagline: "A useful tagline",
      description: "A useful description",
      websiteUrl: "https://parked.example.test",
      submitterId: userId,
      ...chosen,
      requireExplicitSlot: true,
      awaitsPayment: true,
    })

    const request = buildListingCheckout({ tier: "premium", itemType: "product", itemId: parked.id, wantedWeek })
    assert.equal((await post(request)).status, 200)
    const [{ id }] = await database.sql`SELECT id FROM payments`
    await settleListingPayment({ paymentId: id })

    const row = await readListing(database.sql, parked.id)
    assert.deepEqual([row.tier, row.year, row.week], ["premium", target.isoYear, target.isoWeek])

    const started = buildListingCheckout({ tier: "premium", itemType: "product", itemId: parked.id, wantedWeek: current })
    assert.equal("launchWeek" in started, false)
  })

  test("after booking closes, checkout keeps a booked week and refuses it for anyone else", async (t) => {
    // Sunday 18:15 UTC before the target week, 45 minutes after its booking closed.
    t.mock.timers.enable({ apis: ["Date"], now: target.startDate.getTime() - 5.75 * 60 * 60 * 1000 })
    const closed = { year: target.isoYear, week: target.isoWeek }
    const open = shiftWeek(closed.year, closed.week, 1)
    const wants = { tier: "premium", launchYear: closed.year, launchWeek: closed.week }
    const readWeek = async (itemId: string) => {
      const [payment] = await database.sql`SELECT metadata FROM payments WHERE product_id = ${itemId}`
      return parseRequestedWeek(payment.metadata)
    }

    const booked = await insertListing(database.sql, { userId, ...closed })
    assert.equal((await post({ itemId: booked, ...wants })).status, 200)
    assert.deepEqual(await readWeek(booked), closed)

    const later = await insertListing(database.sql, { userId, ...open })
    assert.equal((await post({ itemId: later, ...wants })).status, 400)

    const unpaid = await insertListing(database.sql, { userId, ...closed })
    await database.sql`UPDATE launches SET launch_status = 'cancelled' WHERE product_id = ${unpaid}`
    assert.equal((await post({ itemId: unpaid, ...wants })).status, 400)
    assert.equal((await post({ itemId: unpaid, tier: "premium" })).status, 200)
    assert.deepEqual(await readWeek(unpaid), open)
  })

  test("without a week, an unpaid choice is reused unless it started, was paid over, or the listing is live", async () => {
    const next = shiftWeek(current.year, current.week, 1)
    const wanted = { year: target.isoYear, week: target.isoWeek }
    const earlier = new Date(Date.now() - 60_000)
    const earliest = new Date(Date.now() - 120_000)
    const checkoutWeek = async (itemId: string) => {
      const result = await post({ itemId, tier: "premium+" })
      assert.equal(result.status, 200, JSON.stringify(result.body))
      const [payment] = await database.sql`
        SELECT metadata FROM payments WHERE product_id = ${itemId} ORDER BY created_at DESC LIMIT 1`
      return parseRequestedWeek(payment.metadata)
    }

    for (const status of ["pending", "failed"]) {
      const itemId = await insertListing(database.sql, { userId, ...next })
      await insertPayment(database.sql, { userId, itemId, status, requestedWeek: wanted, createdAt: earlier })
      assert.deepEqual(await checkoutWeek(itemId), wanted)
    }

    const started = await insertListing(database.sql, { userId, ...next })
    await insertPayment(database.sql, { userId, itemId: started, requestedWeek: current, createdAt: earlier })
    assert.equal(await checkoutWeek(started), null)

    const paidOver = await insertListing(database.sql, { userId, ...next, tier: "premium" })
    await insertPayment(database.sql, { userId, itemId: paidOver, requestedWeek: wanted, createdAt: earliest })
    await insertPayment(database.sql, { userId, itemId: paidOver, status: "succeeded", requestedWeek: next, createdAt: earlier })
    assert.equal(await checkoutWeek(paidOver), null)

    const live = await insertListing(database.sql, { userId, ...shiftWeek(current.year, current.week, -1), status: "approved" })
    await insertPayment(database.sql, { userId, itemId: live, requestedWeek: wanted, createdAt: earlier })
    assert.equal(await checkoutWeek(live), null)
  })

  test("an ad payment remembers the Dodo product it was sold with", async () => {
    const productId = await insertListing(database.sql, { userId, ...current, status: "approved" })
    const result = await post({
      paymentType: "ad",
      itemType: undefined,
      tier: undefined,
      productId,
      placement: "feed",
      selectedWeeks: [{ isoYear: target.isoYear, isoWeek: target.isoWeek }],
    })
    assert.equal(result.status, 200, JSON.stringify(result.body))
    const [payment] = await readPayments()
    assert.equal(JSON.parse(payment.metadata).dodoProductId, TEST_AD_PRODUCT)
  })

  test("old clients without a week still work, and the prepaid return keeps premium+", async () => {
    const itemId = await insertListing(database.sql, { userId, ...shiftWeek(current.year, current.week, 1) })
    assert.equal((await post({ itemId })).status, 200)
    const [payment] = await readPayments()
    assert.equal(parseRequestedWeek(payment.metadata), null)

    calls.length = 0
    assert.equal((await post({ itemType: undefined, tier: "premium+", returnToSubmit: true })).status, 200)
    assert.equal(returnParams().get("tier"), "premium+")
  })

  test("rejects bad weeks, live listings with a week, and equal or lower plans before any charge", async () => {
    const next = shiftWeek(current.year, current.week, 1)
    const free = await insertListing(database.sql, { userId, ...next })
    const plus = await insertListing(database.sql, { userId, ...next, tier: "premium+" })
    const live = await insertListing(database.sql, { userId, ...shiftWeek(current.year, current.week, -1), status: "approved" })

    const rejected: Array<[Record<string, unknown>, number]> = [
      [{ itemId: free, launchYear: current.year, launchWeek: current.week }, 400],
      [{ itemId: free, launchYear: target.isoYear }, 422],
      [{ itemId: live, ...chosen }, 400],
      [{ itemId: plus, tier: "premium" }, 400],
      [{ itemId: plus, tier: "premium+" }, 400],
    ]
    for (const [body, status] of rejected) assert.equal((await post(body)).status, status)

    assert.equal(calls.length, 0)
    assert.equal((await readPayments()).length, 0)
    assert.equal((await post({ itemId: live })).status, 200)
  })

  test("the paid confirmation email uses a different key from the free one", async () => {
    Object.assign(process.env, { RESEND_API_KEY: "test-only", EMAIL_FROM: "test@example.test" })
    const { sendSubmissionReceivedEmail } = await import("@/lib/email/submission")
    const listing = { id: "item-1", name: "Item", slug: "item", itemType: "product" as const, ...chosen }

    for (const tier of ["free", "premium", "premium"]) {
      await sendSubmissionReceivedEmail({ to: "maker@example.test", listing: { ...listing, tier } })
    }
    const keys = calls.map((call) => call.headers["Idempotency-Key"])
    assert.notEqual(keys[0], keys[1])
    assert.equal(keys[1], keys[2])
  })
})
