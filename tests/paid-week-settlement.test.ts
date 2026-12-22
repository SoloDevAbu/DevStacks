import test, { after, before, beforeEach, describe, mock } from "node:test"
import assert from "node:assert/strict"
import { createHmac, randomUUID } from "node:crypto"
import type { NextRequest } from "next/server"
import {
  SKIP_WITHOUT_DATABASE,
  createTestDatabase,
  insertBlog,
  insertListing,
  insertPayment,
  insertUser,
  readListing,
  readPaymentStatus,
} from "./helpers/test-database"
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

  before(async () => {
    database = await createTestDatabase()
    settle = await import("@/db/queries/payments/settle-listing")
    // The Dodo adapter's ES module bundle reads __dirname, which Node defines only for CommonJS.
    Object.assign(globalThis, { __dirname: "." })
    webhook = await import("@/app/api/webhook/dodo-payments/route")
    mock.method(console, "error", (...args: unknown[]) => errors.push(args.join(" ")))
    mock.method(console, "warn", () => {})
  })
  after(() => database?.drop())
  beforeEach(async () => {
    errors.length = 0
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
    const response = await webhook.POST(request as NextRequest)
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
      refunds: [],
      retry_attempt: 0,
      settlement_amount: 1500,
      settlement_currency: "USD",
      total_amount: 1500,
      ...extra,
    })
  const sendRefund = (paymentId: string, isPartial = false) =>
    send("refund.succeeded", {
      payload_type: "Refund",
      customer,
      is_partial: isPartial,
      metadata: {},
      payment_id: `dodo_${paymentId}`,
      refund_id: "ref",
      status: "succeeded",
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
    assert.deepEqual(outcomes.sort(), ["already-settled", "already-settled", "applied"])

    // A replay after the maker's week changed must not move it back.
    await database.sql`UPDATE products SET launch_week = 5 WHERE id = ${itemId}`
    assert.equal((await run(paymentId)).outcome, "already-settled")
    assert.equal((await readListing(database.sql, itemId)).week, 5)
  })

  test("an error halfway rolls back the claim, and the next delivery repairs it", async () => {
    const itemId = await insertListing(database.sql, { userId, ...FREE_WEEK })
    const paymentId = await insertPayment(database.sql, { userId, itemId, requestedWeek: PAID_WEEK })
    await database.sql.unsafe(`
      CREATE FUNCTION fail_launch() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'forced'; END $$;
      CREATE TRIGGER fail_launch BEFORE UPDATE ON launches FOR EACH ROW EXECUTE FUNCTION fail_launch();`)

    try {
      await assert.rejects(run(paymentId))
      assert.equal(await readPaymentStatus(database.sql, paymentId), "pending")
      const row = await readListing(database.sql, itemId)
      assert.deepEqual([row.tier, row.week], ["free", 3])
    } finally {
      await database.sql.unsafe("DROP TRIGGER fail_launch ON launches; DROP FUNCTION fail_launch();")
    }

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

    assert.equal(late.outcome === "applied" && late.isDuplicate, true)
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

  test("a deleted listing records the payment and changes nothing else", async () => {
    const itemId = await insertListing(database.sql, { userId, ...FREE_WEEK })
    await database.sql`UPDATE products SET is_deleted = true WHERE id = ${itemId}`
    const paymentId = await insertPayment(database.sql, { userId, itemId, requestedWeek: PAID_WEEK })
    assert.equal((await run(paymentId)).outcome, "listing-unavailable")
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

      for (const extra of [{ total_amount: 1200, discount_id: "dsc_1" }, { total_amount: 0, discount_id: "dsc_2" }]) {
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
      assert.match(loggedAbout(paymentId).at(-1)!, /Duplicate charge dodo_second/)

      const again = await insertPayment(database.sql, { userId, itemId })
      await sendPayment("succeeded", again)
      assert.match(loggedAbout(again)[0], /Duplicate payment/)
    })

    test("a refund falls back to the best plan still paid for, then to free, and keeps the week", async () => {
      const { itemId, paymentId } = await setup()
      const plus = await insertPayment(database.sql, { userId, itemId, tier: "premium+", amount: 1500 })
      await sendPayment("succeeded", paymentId)
      await sendPayment("succeeded", plus)
      assert.equal((await readListing(database.sql, itemId)).tier, "premium+")

      await sendRefund(plus, true)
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
