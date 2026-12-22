import test, { after, before, beforeEach, describe } from "node:test"
import assert from "node:assert/strict"
import {
  SKIP_WITHOUT_DATABASE,
  createTestDatabase,
  insertListing,
  insertPayment,
  insertUser,
  readListing,
} from "./helpers/test-database"
import { MAX_FREE_LAUNCHES_PER_WEEK } from "@/constants/launches"
import { getUpcomingLaunchWeeks } from "@/utils/iso-weeks"

describe("booking a launch week", { skip: SKIP_WITHOUT_DATABASE }, () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>
  let createProduct: typeof import("@/db/queries/products/create").createProduct
  let createTool: typeof import("@/db/queries/tools/create").createTool
  let countFree: typeof import("@/db/queries/launches/availability").countFreeLaunchesBooked
  let settle: typeof import("@/db/queries/payments/settle-listing").settleListingPayment
  let userId: string
  let counter = 0

  const [first, second, third] = getUpcomingLaunchWeeks()

  before(async () => {
    database = await createTestDatabase()
    ;({ createProduct } = await import("@/db/queries/products/create"))
    ;({ createTool } = await import("@/db/queries/tools/create"))
    ;({ countFreeLaunchesBooked: countFree } = await import("@/db/queries/launches/availability"))
    ;({ settleListingPayment: settle } = await import("@/db/queries/payments/settle-listing"))
  })
  after(() => database?.drop())
  beforeEach(async () => {
    await database.reset()
    userId = await insertUser(database.sql)
  })

  const fill = async ({ isoYear, isoWeek }: typeof first, count = MAX_FREE_LAUNCHES_PER_WEEK) => {
    for (let i = 0; i < count; i++) {
      await insertListing(database.sql, { userId, year: isoYear, week: isoWeek })
    }
  }
  const submission = (extra: { fallbackToOpenWeek?: boolean; paymentId?: string } = {}) => ({
    name: `Item ${++counter}`,
    tagline: "A useful tagline",
    description: "A useful description",
    websiteUrl: `https://item-${counter}.example.test`,
    submitterId: userId,
    launchYear: first.isoYear,
    launchWeek: first.isoWeek,
    requireExplicitSlot: true,
    ...extra,
  })
  const free = ({ isoYear, isoWeek }: typeof first) => countFree(isoYear, isoWeek)
  const isConflict = (error: unknown) => (error as { status?: number }).status === 409

  test("a plain free submission still gets a 409 on a full week", async () => {
    await fill(first)
    await assert.rejects(createProduct(submission()), isConflict)
    await assert.rejects(createTool(submission()), isConflict)
    assert.equal(await free(first), MAX_FREE_LAUNCHES_PER_WEEK)
  })

  test("awaiting payment, a full week falls back to the next open one and the payment moves it", async () => {
    await fill(first)
    await fill(second)

    const product = await createProduct(submission({ fallbackToOpenWeek: true }))
    assert.deepEqual([product.launchYear, product.launchWeek, product.tier], [third.isoYear, third.isoWeek, "free"])
    assert.equal(await free(third), 1)

    const paymentId = await insertPayment(database.sql, {
      userId,
      itemId: product.id,
      requestedWeek: { year: first.isoYear, week: first.isoWeek },
    })
    await settle({ paymentId })

    const row = await readListing(database.sql, product.id)
    assert.deepEqual([row.tier, row.year, row.week], ["premium", first.isoYear, first.isoWeek])
    assert.equal(await free(first), MAX_FREE_LAUNCHES_PER_WEEK)
    assert.equal(await free(third), 0)
  })

  test("awaiting payment, an open week is booked as asked", async () => {
    const tool = await createTool(submission({ fallbackToOpenWeek: true }))
    assert.deepEqual([tool.launchYear, tool.launchWeek], [first.isoYear, first.isoWeek])
  })

  test("simultaneous submissions never exceed the free limit", async () => {
    await fill(first, MAX_FREE_LAUNCHES_PER_WEEK - 1)

    const results = await Promise.allSettled([
      createProduct(submission()),
      createTool(submission()),
      createProduct(submission({ fallbackToOpenWeek: true })),
      createTool(submission({ fallbackToOpenWeek: true })),
    ])

    assert.equal(await free(first), MAX_FREE_LAUNCHES_PER_WEEK)
    const booked = results.filter((result) => result.status === "fulfilled").length
    assert.equal((await free(first)) + (await free(second)), MAX_FREE_LAUNCHES_PER_WEEK - 1 + booked)
    for (const result of results) {
      if (result.status === "rejected") assert.equal(isConflict(result.reason), true)
    }
  })

  test("one credit used by two requests creates one paid listing in a full week", async () => {
    await fill(first)
    const paymentId = await insertPayment(database.sql, { userId, status: "succeeded", tier: "premium+" })

    const results = await Promise.allSettled([
      createProduct(submission({ paymentId })),
      createTool(submission({ paymentId })),
    ])

    const created = results.filter((result) => result.status === "fulfilled")
    const rejected = results.filter((result) => result.status === "rejected")
    assert.equal(created.length, 1)
    assert.equal(rejected.length, 1)
    assert.equal(isConflict(rejected[0].reason), true)
    assert.equal(created[0].value.tier, "premium+")
    assert.equal(created[0].value.launchWeek, first.isoWeek)

    const [{ attached }] = await database.sql`
      SELECT (tool_id IS NOT NULL)::int + (product_id IS NOT NULL)::int AS attached FROM payments WHERE id = ${paymentId}`
    assert.equal(attached, 1)
    const [{ total }] = await database.sql`
      SELECT (SELECT count(*) FROM products) + (SELECT count(*) FROM tools) AS total`
    assert.equal(Number(total), MAX_FREE_LAUNCHES_PER_WEEK + 1)

    await assert.rejects(createProduct(submission({ paymentId })), isConflict)
  })

  test("another user's credit or an unpaid one never grants a plan", async () => {
    const stranger = await insertUser(database.sql)
    const theirs = await insertPayment(database.sql, { userId: stranger, status: "succeeded" })
    const unpaid = await insertPayment(database.sql, { userId })
    for (const paymentId of [theirs, unpaid]) {
      assert.equal((await createProduct(submission({ paymentId }))).tier, "free")
    }
  })
})
