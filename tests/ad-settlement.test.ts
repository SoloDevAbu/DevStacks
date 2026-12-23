import test, { after, before, beforeEach, describe } from "node:test"
import assert from "node:assert/strict"
import {
  SKIP_WITHOUT_DATABASE,
  createTestDatabase,
  insertAd,
  insertListing,
  insertPayment,
  insertUser,
  readAd,
  readListing,
  readPaymentStatus,
  readRefundsDue,
  withFailingLaunchUpdate,
} from "./helpers/test-database"
import { AD_HOLD_DURATION_MINUTES, AD_SLOTS_PER_WEEK } from "@/constants/ads"
import { getISOWeekRange } from "@/utils/iso-weeks"

const NOW = new Date("2026-12-22T10:00:00Z")
const LAUNCH_WEEK = { year: 2027, week: 3 }

describe("ad settlement", { skip: SKIP_WITHOUT_DATABASE }, () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>
  let settle: typeof import("@/db/queries/payments/settle-ad")
  let userId: string
  let productId: string

  before(async () => {
    database = await createTestDatabase()
    settle = await import("@/db/queries/payments/settle-ad")
  })
  after(() => database?.drop())
  beforeEach(async () => {
    await database.reset()
    userId = await insertUser(database.sql)
    productId = await insertListing(database.sql, { userId, ...LAUNCH_WEEK })
  })

  const setup = async (weeks = [10], status = "pending") => {
    const adId = await insertAd(database.sql, { userId, productId, weeks, tierBonus: "premium" })
    const paymentId = await insertPayment(database.sql, { userId, itemId: productId, adId, status })
    return { adId, paymentId }
  }
  const fillWeek = async (week: number, options: { status?: string; bookedAt?: Date }) => {
    for (let i = 0; i < AD_SLOTS_PER_WEEK; i++) {
      await insertAd(database.sql, { userId, productId, weeks: [week], ...options })
    }
  }
  const run = (paymentId: string, now = NOW) => settle.settleAdPayment({ paymentId, now })

  test("one week that is full or over keeps the whole ad off, and the charge is still recorded", async () => {
    await fillWeek(12, { status: "active" })
    await fillWeek(14, { status: "pending_payment" })

    const cases: Array<[number[], Date, RegExp]> = [
      [[11, 12], NOW, /week 12 of 2027 has no free slot/],
      [[13, 14], NOW, /week 14 of 2027 has no free slot/],
      [[15, 16], new Date(getISOWeekRange(2027, 16).startDate), /week 15 of 2027 has ended/],
    ]
    for (const [weeks, now, reason] of cases) {
      const { adId, paymentId } = await setup(weeks)
      const result = await run(paymentId, now)
      assert.equal(result.outcome, "unavailable")
      assert.match(result.refundDue!.reason, reason)
      assert.deepEqual(await readRefundsDue(database.sql, paymentId), [result.refundDue])
      assert.deepEqual(await readAd(database.sql, adId), { status: "paused", weeks: ["expired"] })
      assert.equal(await readPaymentStatus(database.sql, paymentId), "succeeded")
    }
    assert.equal((await readListing(database.sql, productId)).tier, "free")
  })

  test("a running week and slots held by abandoned checkouts don't block a payment", async () => {
    const bookedAt = new Date(Date.now() - (AD_HOLD_DURATION_MINUTES + 1) * 60_000)
    await fillWeek(10, { status: "pending_payment", bookedAt })
    await fillWeek(10, { status: "expired" })

    const { adId, paymentId } = await setup([10, 11], "failed")
    const result = await run(paymentId, getISOWeekRange(2027, 10).endDate)
    assert.equal(result.outcome, "applied")
    assert.deepEqual(await readAd(database.sql, adId), { status: "active", weeks: ["active"] })
    assert.equal((await readListing(database.sql, productId)).tier, "premium")
  })

  test("late payments racing for the last slot sell it once", async () => {
    for (let i = 1; i < AD_SLOTS_PER_WEEK; i++) {
      await insertAd(database.sql, { userId, productId, status: "active" })
    }
    // Declined ads hold no slot, so neither payment sees the other's booking.
    const rivals = [await setup([10], "failed"), await setup([10], "failed")]
    for (const { paymentId } of rivals) await settle.failAdPayment({ paymentId })

    const results = await Promise.all(rivals.map(({ paymentId }) => run(paymentId)))
    assert.deepEqual(results.map((result) => result.outcome).sort(), ["applied", "unavailable"])
  })

  test("two charges at the same moment settle once and name the first charge", async () => {
    const { paymentId } = await setup()
    const results = await Promise.all(
      ["dodo_a", "dodo_b"].map((dodoPaymentId) =>
        settle.settleAdPayment({ paymentId, dodoPaymentId, now: NOW })
      )
    )
    const repeated = results.find((result) => result.outcome === "not-open")
    assert.equal(results.filter((result) => result.outcome === "applied").length, 1)
    assert.match(repeated!.refundDue!.reason, /already succeeded by dodo_[ab]$/)
    assert.deepEqual(await readRefundsDue(database.sql, paymentId), [repeated!.refundDue])
  })

  test("an ad for a deleted or transferred listing stays off and is owed a refund", async () => {
    const otherId = await insertUser(database.sql)
    const cases: Array<[() => Promise<unknown>, RegExp]> = [
      [() => database.sql`UPDATE products SET submitter_id = ${otherId} WHERE id = ${productId}`, /no longer belongs to the buyer/],
      [() => database.sql`UPDATE products SET is_deleted = true, submitter_id = ${userId} WHERE id = ${productId}`, /listing was deleted/],
      [() => database.sql`DELETE FROM products WHERE id = ${productId}`, /deleted|no longer exists/],
    ]
    const orders = [await setup([20]), await setup([21]), await setup([22])]
    for (const [index, [change, reason]] of cases.entries()) {
      const { adId, paymentId } = orders[index]
      await change()
      assert.equal((await run(paymentId)).outcome, "unavailable")
      assert.match((await readRefundsDue(database.sql, paymentId))[0].reason, reason)
      const active = await database.sql`SELECT 1 FROM ad_weeks WHERE ad_id = ${adId} AND status = 'active'`
      assert.equal(active.length, 0)
    }
    if ((await database.sql`SELECT 1 FROM products WHERE id = ${productId}`).length > 0) {
      assert.equal((await readListing(database.sql, productId)).tier, "free")
    }
  })

  test("an error halfway rolls everything back, and the next delivery repairs it", async () => {
    const { adId, paymentId } = await setup()
    await withFailingLaunchUpdate(database.sql, async () => {
      await assert.rejects(run(paymentId))
      assert.equal(await readPaymentStatus(database.sql, paymentId), "pending")
      assert.deepEqual(await readAd(database.sql, adId), { status: "pending_payment", weeks: ["pending_payment"] })
    })
    assert.equal((await run(paymentId)).outcome, "applied")
    assert.equal((await readAd(database.sql, adId)).status, "active")
  })

  test("a new checkout never cancels an ad whose payment is landing at that moment", async () => {
    const { cancelPendingAdsForProduct } = await import("@/db/queries/ads")
    const { adId } = await setup()
    let cancelling: Promise<string[]> | undefined
    await database.sql.begin(async (tx) => {
      await tx`UPDATE ads SET status = 'active' WHERE id = ${adId}`
      await tx`UPDATE ad_weeks SET status = 'active' WHERE ad_id = ${adId}`
      cancelling = cancelPendingAdsForProduct({ userId, placement: "feed", productId })
      await new Promise((resolve) => setTimeout(resolve, 300))
    })
    assert.deepEqual(await cancelling, [])
    assert.deepEqual(await readAd(database.sql, adId), { status: "active", weeks: ["active"] })
  })
})
