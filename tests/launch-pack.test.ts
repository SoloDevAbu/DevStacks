import test, { after, before, beforeEach, describe, mock } from "node:test"
import assert from "node:assert/strict"
import { NextRequest } from "next/server"
import {
  SKIP_WITHOUT_DATABASE,
  createTestDatabase,
  insertListing,
  insertPayment,
  insertUser,
  readListing,
} from "./helpers/test-database"
import { LAUNCH_PACK, LAUNCH_PACK_OFFER } from "@/constants/launch-pack"
import { getPaymentProblem } from "@/lib/payments/verify-webhook-payment"
import { getCurrentWeek, getUpcomingLaunchWeeks, shiftWeek } from "@/utils/iso-weeks"
import { getPackExpiry } from "@/utils/payments/pack"

const PACK_PRODUCT = "prod_pack"

test("the offer's price and saving follow the Premium price", () => {
  assert.equal(
    LAUNCH_PACK_OFFER,
    "Launching more than one? Get 5 Premium launches for $49 and save $26."
  )
  assert.equal(
    getPackExpiry(new Date("2026-12-27T10:00:00Z"), { validMonths: 12 }).toISOString(),
    "2027-12-27T10:00:00.000Z"
  )
})

describe("launch packs", { skip: SKIP_WITHOUT_DATABASE }, () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>
  let checkout: typeof import("@/app/api/checkout/route")
  let settle: typeof import("@/db/queries/payments/settle-listing")
  let packs: typeof import("@/db/queries/payments/launch-packs")
  let credits: typeof import("@/db/queries/users/get-user-credits")
  let create: typeof import("@/db/queries/products/create")
  let userId: string
  let returnUrl = ""

  const current = getCurrentWeek()
  const [first, second, third] = getUpcomingLaunchWeeks()
  const early = { launchYear: first.isoYear, launchWeek: first.isoWeek }

  before(async () => {
    database = await createTestDatabase()
    Object.assign(process.env, {
      BETTER_AUTH_SECRET: "test-only-secret-that-is-long-enough-000",
      BETTER_AUTH_URL: "http://localhost:3000",
      DODO_PAYMENTS_API_KEY: "test-only",
      DODO_PAYMENTS_ENVIRONMENT: "test_mode",
      DODO_PRODUCT_PREMIUM_PACK: PACK_PRODUCT,
    })
    mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
      returnUrl = JSON.parse(String(init.body)).return_url
      return Response.json({ checkout_url: "https://pay.example.test", session_id: "sess" })
    })
    const { auth } = await import("@/lib/auth")
    mock.method(auth.api, "getSession", async () => ({
      user: { id: userId, email: "maker@example.test", name: "Maker" },
    }))
    checkout = await import("@/app/api/checkout/route")
    settle = await import("@/db/queries/payments/settle-listing")
    packs = await import("@/db/queries/payments/launch-packs")
    credits = await import("@/db/queries/users/get-user-credits")
    create = await import("@/db/queries/products/create")
  })
  after(() => database?.drop())
  beforeEach(async () => {
    await database.reset()
    userId = await insertUser(database.sql)
  })

  const buy = (body: Record<string, unknown> = {}) =>
    checkout.POST(
      new NextRequest("http://localhost:3000/api/checkout", {
        method: "POST",
        body: JSON.stringify({ paymentType: "pack", ...body }),
      })
    )

  const buyAndPay = async (now?: Date) => {
    const response = await buy()
    assert.equal(response.status, 200)
    const { paymentId } = await response.json()
    const settlement = await settle.settleListingPayment({ paymentId, dodoPaymentId: `dodo_${paymentId}`, now })
    assert.equal(settlement.outcome, "credit")
    return paymentId as string
  }

  let nextUrl = 0
  const launch = (paymentId: string, week = early) =>
    create.createProduct({
      name: "Paperkite",
      tagline: "A tagline",
      description: "A description",
      websiteUrl: `https://pack-${++nextUrl}.example.test`,
      submitterId: userId,
      paymentId,
      ...week,
    })

  const apply = (packPaymentId: string, itemId: string, week: Partial<typeof early> = early) =>
    settle.applyPackLaunch({ packPaymentId, userId, itemType: "product", itemId, ...week })

  const left = async () => (await packs.getLaunchPackBalance(userId))?.left ?? 0

  test("checkout sells the pack at its price and returns the buyer to where they were", async () => {
    assert.equal((await buy({ returnToSubmit: true })).status, 200)
    const [payment] = await database.sql`SELECT * FROM payments`
    assert.equal(payment.amount, 4900)
    assert.equal(payment.tier, null)
    assert.match(returnUrl, /\/submit\?unlocked=true&tier=premium&pack=true$/)

    const paid = { currency: "USD", checkout_session_id: "sess", product_cart: [{ product_id: PACK_PRODUCT }] }
    const expected = { ...payment, paymentType: payment.payment_type, dodoCheckoutSessionId: "sess" }
    assert.equal(getPaymentProblem({ ...paid, total_amount: 4900 }, expected as never), null)
    assert.match(getPaymentProblem({ ...paid, total_amount: 1500 }, expected as never) ?? "", /expected 4900/)

    assert.equal((await buy()).status, 200)
    assert.match(returnUrl, /\/dashboard\?pack=true$/)
  })

  test("nothing is stored or sold while the Dodo product is missing", async () => {
    delete process.env.DODO_PRODUCT_PREMIUM_PACK
    try {
      assert.equal((await buy()).status, 503)
      assert.equal((await database.sql`SELECT 1 FROM payments`).length, 0)
    } finally {
      process.env.DODO_PRODUCT_PREMIUM_PACK = PACK_PRODUCT
    }
  })

  test("an unpaid pack gives nothing, and a repeated payment event opens it once", async () => {
    const { paymentId } = await (await buy()).json()
    assert.equal(await left(), 0)
    await assert.rejects(apply(paymentId, await insertListing(database.sql, { userId, ...shiftWeek(current.year, current.week, 3) })), /not found/)

    await settle.settleListingPayment({ paymentId, dodoPaymentId: "dodo_1" })
    assert.equal((await settle.settleListingPayment({ paymentId, dodoPaymentId: "dodo_1" })).outcome, "not-open")
    assert.equal(await left(), LAUNCH_PACK.launches)
  })

  test("each new launch takes one from the pack without another payment, and the sixth is refused", async () => {
    const packId = await buyAndPay()
    for (let used = 1; used <= LAUNCH_PACK.launches; used++) {
      const created = await launch(packId)
      assert.equal(created.tier, "premium")
      assert.equal(await left(), LAUNCH_PACK.launches - used)
    }
    await assert.rejects(launch(packId), /has been used/)
    const [{ count, charged }] = await database.sql`SELECT count(*)::int AS count, sum(amount)::int AS charged FROM payments`
    assert.equal(count, 1 + LAUNCH_PACK.launches)
    assert.equal(charged, LAUNCH_PACK.priceInCents)
    assert.equal((await database.sql`SELECT 1 FROM products`).length, LAUNCH_PACK.launches)
  })

  test("two launches at once can't share the last one", async () => {
    const packId = await buyAndPay()
    await database.sql`UPDATE launch_packs SET launches_used = 4`
    const results = await Promise.allSettled([launch(packId), launch(packId)])
    assert.deepEqual(results.map(({ status }) => status).sort(), ["fulfilled", "rejected"])
    assert.equal(await left(), 0)
  })

  test("an expired, refunded or someone else's pack can't be used", async () => {
    const packId = await buyAndPay(new Date("2025-01-01T00:00:00Z"))
    assert.equal(await left(), 0)
    await assert.rejects(launch(packId), /expired/)

    const refunded = await buyAndPay()
    assert.equal(await left(), LAUNCH_PACK.launches)
    await settle.refundPayment({ paymentId: refunded, dodoPaymentId: `dodo_${refunded}` })
    assert.equal(await left(), 0)
    assert.equal((await launch(refunded)).tier, "free")

    const owned = await buyAndPay()
    userId = await insertUser(database.sql)
    assert.equal(await left(), 0)
    assert.equal((await launch(owned)).tier, "free")
  })

  test("a single prepaid launch is used before the pack, and the pack that ends first before the other", async () => {
    const older = await buyAndPay()
    await buyAndPay()
    await database.sql`UPDATE launch_packs SET expires_at = now() + interval '1 day' WHERE payment_id = ${older}`
    const credit = await credits.getUserAvailableListingCredit(userId)
    assert.equal(credit?.id, older)
    assert.equal(credit?.pack?.left, 2 * LAUNCH_PACK.launches)

    const single = await insertPayment(database.sql, { userId, status: "succeeded", createdAt: new Date("2026-01-01") })
    assert.deepEqual(await credits.getUserAvailableListingCredit(userId), { id: single, tier: "premium", pack: null })
  })

  test("a waiting free launch moves to an earlier week with a pack launch", async () => {
    const packId = await buyAndPay()
    const itemId = await insertListing(database.sql, { userId, year: third.isoYear, week: third.isoWeek })
    const settlement = await apply(packId, itemId)
    assert.equal(settlement.outcome, "applied")

    const listing = await readListing(database.sql, itemId)
    assert.deepEqual([listing.tier, listing.launchTier, listing.year, listing.week], ["premium", "premium", first.isoYear, first.isoWeek])
    assert.equal(await left(), 4)
    await assert.rejects(apply(packId, itemId), /already on the Premium plan/)
    assert.equal(await left(), 4)
  })

  test("a listing that waits for payment is scheduled, and a live one keeps its week", async () => {
    const packId = await buyAndPay()
    const held = await insertListing(database.sql, { userId, year: second.isoYear, week: second.isoWeek })
    await database.sql`UPDATE launches SET launch_status = 'cancelled' WHERE product_id = ${held}`
    await apply(packId, held, {})
    assert.equal((await readListing(database.sql, held)).launchStatus, "scheduled")

    const past = shiftWeek(current.year, current.week, -2)
    const live = await insertListing(database.sql, { userId, ...past, status: "approved" })
    await assert.rejects(apply(packId, live), /already live/)
    await apply(packId, live, {})
    const listing = await readListing(database.sql, live)
    assert.deepEqual([listing.tier, listing.year, listing.week], ["premium", past.year, past.week])
    assert.equal(await left(), 3)
  })

  test("a refused listing takes nothing from the pack", async () => {
    const packId = await buyAndPay()
    const week = { year: third.isoYear, week: third.isoWeek }
    const rejected = await insertListing(database.sql, { userId, ...week, status: "rejected" })
    const foreign = await insertListing(database.sql, { userId: await insertUser(database.sql), ...week })
    const own = await insertListing(database.sql, { userId, ...week })
    await assert.rejects(apply(packId, rejected), /rejected/)
    await assert.rejects(apply(packId, foreign), /not owned/)
    await assert.rejects(apply(packId, own, { launchYear: past(-1).year, launchWeek: past(-1).week }), /not available/)
    assert.equal(await left(), LAUNCH_PACK.launches)
  })

  const past = (weeks: number) => shiftWeek(current.year, current.week, weeks)
})
