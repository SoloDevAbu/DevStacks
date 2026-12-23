import test, { after, before, beforeEach, describe, mock } from "node:test"
import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { NextRequest } from "next/server"
import { installFakeDb } from "./helpers/fake-db"
import {
  SKIP_WITHOUT_DATABASE,
  createTestDatabase,
  insertListing,
  insertPayment,
  insertUser,
  readListing,
  readPaymentStatus,
  readRefundsDue,
} from "./helpers/test-database"

const ADMIN_EMAIL = "owner@example.test"
const ORIGIN = "http://localhost:3000"

Object.assign(process.env, {
  ADMIN_EMAILS: ADMIN_EMAIL,
  BETTER_AUTH_SECRET: "test-only-secret-that-is-long-enough-000",
  BETTER_AUTH_URL: ORIGIN,
})

type SessionUser = { id: string; email: string; name: string; emailVerified: boolean }

const loadRoute = async (user: () => SessionUser | null) => {
  const { auth } = await import("@/lib/auth")
  mock.method(auth.api, "getSession", async () => {
    const current = user()
    return current ? { user: current } : null
  })
  const { POST } = await import("@/app/api/admin/payments/refund-marks/close/route")
  return async (body: unknown, origin: string | null = ORIGIN) => {
    const response = await POST(
      new NextRequest(`${ORIGIN}/api/admin/payments/refund-marks/close`, {
        method: "POST",
        headers: origin ? { origin } : {},
        body: JSON.stringify(body),
      }),
      { params: Promise.resolve({}) }
    )
    return { status: response.status, body: await response.json() }
  }
}

describe("who may close a refund mark", { skip: !SKIP_WITHOUT_DATABASE && "covered with the database" }, () => {
  test("only a verified admin on our own site gets through, and nobody else reaches the database", async () => {
    const queries = installFakeDb()
    const provider = mock.method(globalThis, "fetch", async () => {
      throw new Error("No request may leave this test")
    })
    let user: SessionUser | null = null
    const post = await loadRoute(() => user)
    const mark = { paymentId: randomUUID(), chargeId: "dodo_1" }

    assert.equal((await post(mark)).status, 404)
    user = { id: "maker", email: "maker@example.test", name: "Maker", emailVerified: true }
    assert.equal((await post(mark)).status, 404)
    user = { id: "admin", email: ADMIN_EMAIL, name: "Owner", emailVerified: false }
    assert.equal((await post(mark)).status, 404)
    user = { ...user, emailVerified: true }
    assert.equal((await post(mark, "https://elsewhere.example")).status, 403)
    assert.equal((await post(mark, null)).status, 403)
    assert.equal((await post({ paymentId: "nope", chargeId: "dodo_1" })).status, 400)
    assert.equal((await post({ paymentId: mark.paymentId, chargeId: "" })).status, 400)

    assert.deepEqual(queries, [])
    assert.equal(provider.mock.callCount(), 0)
    mock.restoreAll()
  })
})

describe("closing a refund mark", { skip: SKIP_WITHOUT_DATABASE }, () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>
  let refunds: typeof import("@/db/queries/payments/refunds-due")
  let settle: typeof import("@/db/queries/payments/settle-listing")
  let post: Awaited<ReturnType<typeof loadRoute>>
  let user: SessionUser | null
  let itemId: string
  let paymentId: string

  before(async () => {
    database = await createTestDatabase()
    refunds = await import("@/db/queries/payments/refunds-due")
    settle = await import("@/db/queries/payments/settle-listing")
    post = await loadRoute(() => user)
    mock.method(globalThis, "fetch", async () => {
      throw new Error("No request may leave this test")
    })
  })
  after(async () => {
    mock.restoreAll()
    await database?.drop()
  })
  beforeEach(async () => {
    await database.sql`DELETE FROM admin_audit_log`
    await database.reset()
    const adminId = await insertUser(database.sql)
    user = { id: adminId, email: ADMIN_EMAIL, name: "Owner", emailVerified: true }
    const userId = await insertUser(database.sql)
    itemId = await insertListing(database.sql, { userId, year: 2027, week: 3, tier: "premium" })
    paymentId = await insertPayment(database.sql, { userId, itemId, status: "succeeded", dodoPaymentId: "dodo_1" })
    await database.sql`UPDATE payments SET updated_at = '2026-11-01T00:00:00Z' WHERE id = ${paymentId}`
    for (const chargeId of ["dodo_1", "dodo_2"]) {
      await refunds.refuseCharge({ paymentId, chargeId, reason: "duplicate charge", isOwnSession: false })
    }
  })

  const readLog = () => database.sql`SELECT admin_id, action, target_type, target_id, metadata FROM admin_audit_log`
  const readUpdatedAt = async () => {
    const [row] = await database.sql`SELECT updated_at FROM payments WHERE id = ${paymentId}`
    return new Date(row.updated_at).toISOString()
  }

  test("removes one mark, logs who did it once, and leaves the sale alone", async () => {
    assert.deepEqual((await readRefundsDue(database.sql, paymentId)).map(({ chargeId }) => chargeId), ["dodo_2"])

    const results = await Promise.all([
      post({ paymentId, chargeId: "dodo_2" }),
      post({ paymentId, chargeId: "dodo_2" }),
    ])
    assert.deepEqual(results.map(({ status }) => status), [200, 200])
    assert.deepEqual(results.map(({ body }) => body.closed).sort(), [false, true])
    assert.equal((await post({ paymentId, chargeId: "dodo_2" })).body.closed, false)

    assert.deepEqual(await readRefundsDue(database.sql, paymentId), [])
    const log = await readLog()
    assert.equal(log.length, 1)
    assert.deepEqual(
      [log[0].admin_id, log[0].action, log[0].target_type, log[0].target_id],
      [user?.id, "payment.refund_mark_closed", "payment", paymentId]
    )
    assert.equal(log[0].metadata.reviewNote, "duplicate charge")

    assert.equal(await readPaymentStatus(database.sql, paymentId), "succeeded")
    assert.equal((await readListing(database.sql, itemId)).tier, "premium")
    // The start of the paid placement is read from updated_at.
    assert.equal(await readUpdatedAt(), "2026-11-01T00:00:00.000Z")
  })

  test("a maker can't close a mark, and a refund that arrives later still counts", async () => {
    const admin = user
    user = { id: "maker", email: "maker@example.test", name: "Maker", emailVerified: true }
    assert.equal((await post({ paymentId, chargeId: "dodo_2" })).status, 404)
    assert.equal((await readRefundsDue(database.sql, paymentId)).length, 1)
    assert.equal((await readLog()).length, 0)

    user = admin
    await post({ paymentId, chargeId: "dodo_2" })
    await settle.refundPayment({ paymentId, dodoPaymentId: "dodo_1" })
    assert.equal(await readPaymentStatus(database.sql, paymentId), "refunded")
    assert.equal((await readListing(database.sql, itemId)).tier, "free")
  })
})
