import test, { after, before, beforeEach, describe, mock } from "node:test"
import assert from "node:assert/strict"
import { NextRequest } from "next/server"
import {
  SKIP_WITHOUT_DATABASE,
  createTestDatabase,
  insertUser,
} from "./helpers/test-database"
import {
  FREE_REASON,
  FREE_REASON_DETAILS_MAX,
  FREE_REASON_LABEL,
} from "@/constants/free-reason"

const DAY_MS = 24 * 60 * 60 * 1000

test("the reasons quote the Premium price", () => {
  assert.equal(FREE_REASON_LABEL.price, "$15 is too much for me")
  assert.equal(
    FREE_REASON_LABEL.unclear_value,
    "I'm not sure what I get for $15"
  )
})

describe("why did you choose free?", { skip: SKIP_WITHOUT_DATABASE }, () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>
  let queries: typeof import("@/db/queries/launches/free-reasons")
  let admin: typeof import("@/db/queries/admin/free-reasons")
  let route: typeof import("@/app/api/launches/free-reason/route")
  let userId: string | null

  const skipped = { reasons: [], details: "" }

  const post = (body: unknown) =>
    route.POST(
      new NextRequest("http://localhost:3000/api/launches/free-reason", {
        method: "POST",
        body: JSON.stringify(body),
      })
    )

  const readRows = () =>
    database.sql`SELECT reasons, details, answered_at FROM free_launch_reasons WHERE user_id = ${userId}`

  before(async () => {
    database = await createTestDatabase()
    Object.assign(process.env, {
      BETTER_AUTH_SECRET: "test-only-secret-that-is-long-enough-000",
      BETTER_AUTH_URL: "http://localhost:3000",
    })
    const { auth } = await import("@/lib/auth")
    mock.method(auth.api, "getSession", async () =>
      userId ? { user: { id: userId } } : null
    )
    queries = await import("@/db/queries/launches/free-reasons")
    admin = await import("@/db/queries/admin/free-reasons")
    route = await import("@/app/api/launches/free-reason/route")
  })

  beforeEach(async () => {
    await database.sql`DELETE FROM free_launch_reasons`
    await database.sql`DELETE FROM rate_limit_buckets`
    userId = await insertUser(database.sql)
  })

  after(async () => {
    mock.restoreAll()
    await database.drop()
  })

  test("a maker who skipped is not asked again for a month", async () => {
    const now = new Date()
    assert.equal(await queries.canAskFreeReason(userId!, now), true)
    await queries.saveFreeReason(userId!, skipped, now)

    const inDays = (days: number) => new Date(now.getTime() + days * DAY_MS)
    assert.equal(await queries.canAskFreeReason(userId!, inDays(29)), false)
    assert.equal(await queries.canAskFreeReason(userId!, inDays(31)), true)
  })

  test("showing and answering at the same moment leave one answered row", async () => {
    const answer = { reasons: [FREE_REASON.PRICE], details: "Maybe later" }
    await Promise.all([
      queries.saveFreeReason(userId!, skipped),
      queries.saveFreeReason(userId!, answer),
    ])
    const rows = await readRows()
    assert.equal(rows.length, 1)
    assert.deepEqual(rows[0].reasons, answer.reasons)
    assert.equal(rows[0].details, answer.details)
    assert.ok(rows[0].answered_at)
  })

  test("the endpoint needs a signed-in maker and a known reason", async () => {
    const valid = { reasons: [FREE_REASON.OTHER], details: "  Because  " }
    assert.equal((await post({ ...valid, reasons: ["nope"] })).status, 422)
    const tooLong = "x".repeat(FREE_REASON_DETAILS_MAX + 1)
    assert.equal((await post({ ...valid, details: tooLong })).status, 422)
    assert.equal((await post(valid)).status, 200)
    const [row] = await readRows()
    assert.equal(row.details, "Because")

    userId = null
    assert.equal((await post(valid)).status, 401)
  })

  test("the admin page counts each reason and leaves out skipped questions", async () => {
    const { PRICE, TRY_FIRST } = FREE_REASON
    const other = await insertUser(database.sql)
    const third = await insertUser(database.sql)
    await queries.saveFreeReason(userId!, {
      reasons: [PRICE, TRY_FIRST],
      details: "",
    })
    await queries.saveFreeReason(other, { reasons: [PRICE], details: "" })
    await queries.saveFreeReason(third, skipped)

    const result = await admin.getAdminFreeReasons()
    assert.equal(result.asked, 3)
    assert.equal(result.answered, 2)
    assert.equal(result.rows.length, 2)
    assert.equal(result.countByReason.get(PRICE), 2)
    assert.equal(result.countByReason.get(TRY_FIRST), 1)
  })
})
