import test, { after, before, beforeEach, describe, mock } from "node:test"
import assert from "node:assert/strict"
import { NextRequest } from "next/server"
import {
  SKIP_WITHOUT_DATABASE,
  createTestDatabase,
  insertListing,
  insertUser,
  readListing,
} from "./helpers/test-database"
import { MAX_FREE_LAUNCHES_PER_WEEK } from "@/constants/launches"
import { buildListingCheckout } from "@/utils/submit/listing-checkout"
import { parseRequestedWeek } from "@/utils/launches/paid-week"
import { getCurrentWeek, getUpcomingLaunchWeeks, shiftWeek } from "@/utils/iso-weeks"

interface ProviderCall {
  url: string
  headers: Record<string, string>
  body: { return_url?: string }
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
      DODO_PRODUCT_PREMIUM_PLUS_LISTING: "prod_plus",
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

  test("the form's checkout request moves a parked listing to the week the buyer wanted", async () => {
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
      fallbackToOpenWeek: true,
    })
    assert.notEqual(parked.launchWeek, target.isoWeek)

    const request = buildListingCheckout({ tier: "premium", itemType: "product", itemId: parked.id, wantedWeek })
    assert.equal((await post(request)).status, 200)
    const [{ id }] = await database.sql`SELECT id FROM payments`
    await settleListingPayment({ paymentId: id })

    const row = await readListing(database.sql, parked.id)
    assert.deepEqual([row.tier, row.year, row.week], ["premium", target.isoYear, target.isoWeek])

    const started = buildListingCheckout({ tier: "premium", itemType: "product", itemId: parked.id, wantedWeek: current })
    assert.equal("launchWeek" in started, false)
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
