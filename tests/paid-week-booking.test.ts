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
import { MAX_FREE_LAUNCHES_PER_WEEK, MAX_FREE_LAUNCHES_WAITING } from "@/constants/launches"
import { getUpcomingLaunchWeeks } from "@/utils/iso-weeks"

describe("booking a launch week", { skip: SKIP_WITHOUT_DATABASE }, () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>
  let createProduct: typeof import("@/db/queries/products/create").createProduct
  let createTool: typeof import("@/db/queries/tools/create").createTool
  let countFree: typeof import("@/db/queries/launches/availability").countFreeLaunchesBooked
  let getWaiting: typeof import("@/db/queries/launches/availability").getWaitingFreeLaunchDates
  let changeWeek: typeof import("@/db/queries/launches/change-week").changeLaunchWeek
  let updateStatus: typeof import("@/db/queries/admin/submissions").updateSubmissionStatus
  let getUserProducts: typeof import("@/db/queries/users/get-user-products").getUserProducts
  let settle: typeof import("@/db/queries/payments/settle-listing").settleListingPayment
  let userId: string
  let otherId: string
  let counter = 0

  const weeks = getUpcomingLaunchWeeks()
  const [first, second, third] = weeks

  before(async () => {
    database = await createTestDatabase()
    ;({ createProduct } = await import("@/db/queries/products/create"))
    ;({ createTool } = await import("@/db/queries/tools/create"))
    ;({ countFreeLaunchesBooked: countFree, getWaitingFreeLaunchDates: getWaiting } = await import("@/db/queries/launches/availability"))
    ;({ changeLaunchWeek: changeWeek } = await import("@/db/queries/launches/change-week"))
    ;({ updateSubmissionStatus: updateStatus } = await import("@/db/queries/admin/submissions"))
    ;({ getUserProducts } = await import("@/db/queries/users/get-user-products"))
    ;({ settleListingPayment: settle } = await import("@/db/queries/payments/settle-listing"))
  })
  after(() => database?.drop())
  beforeEach(async () => {
    await database.reset()
    userId = await insertUser(database.sql)
    otherId = await insertUser(database.sql)
  })

  const fill = async ({ isoYear, isoWeek }: typeof first, count = MAX_FREE_LAUNCHES_PER_WEEK) => {
    for (let i = 0; i < count; i++) {
      await insertListing(database.sql, { userId: otherId, year: isoYear, week: isoWeek })
    }
  }
  const submission = (extra: { awaitsPayment?: boolean; paymentId?: string } = {}) => ({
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

  test("awaiting payment, a listing takes no free spot until the payment books its week", async () => {
    await fill(first)
    const product = await createProduct(submission({ awaitsPayment: true }))
    const tool = await createTool(submission({ awaitsPayment: true }))
    for (const listing of [product, tool]) {
      assert.deepEqual([listing.launchYear, listing.launchWeek, listing.tier], [first.isoYear, first.isoWeek, "free"])
    }
    assert.equal((await readListing(database.sql, product.id)).launchStatus, "cancelled")
    assert.equal(await free(first), MAX_FREE_LAUNCHES_PER_WEEK)
    assert.deepEqual(await getWaiting(userId), [])

    for (const requestedWeek of [{ year: second.isoYear, week: second.isoWeek }, undefined]) {
      const listing = requestedWeek ? product : tool
      const itemType = requestedWeek ? "product" : "tool"
      const paymentId = await insertPayment(database.sql, { userId, itemId: listing.id, itemType, requestedWeek })
      await settle({ paymentId })
      const row = await readListing(database.sql, listing.id, itemType)
      const week = requestedWeek ?? { year: first.isoYear, week: first.isoWeek }
      assert.deepEqual(
        [row.tier, row.week, row.launchTier, row.launchWeek, row.launchStatus],
        ["premium", week.week, "premium", week.week, "scheduled"]
      )
    }
    assert.equal(await free(first), MAX_FREE_LAUNCHES_PER_WEEK)
  })

  test("an unpaid listing can't be approved until its maker books a free week", async () => {
    const product = await createProduct(submission({ awaitsPayment: true }))
    const booked = await createProduct(submission())
    const approve = (id: string) =>
      updateStatus({ itemType: "product", id, status: "approved", reviewerId: otherId })
    await assert.rejects(approve(product.id), /waiting for payment/)
    assert.equal((await approve(booked.id)).status, "approved")

    const dashboard = await getUserProducts(userId)
    const find = (id: string) => dashboard.find((listing) => listing.id === id)
    assert.deepEqual([find(product.id)?.awaitingPayment, find(product.id)?.goesLiveAt], [true, null])
    assert.equal(find(booked.id)?.awaitingPayment, false)

    const request = { itemType: "product" as const, itemId: product.id, launchYear: second.isoYear, launchWeek: second.isoWeek }
    await assert.rejects(changeWeek({ ...request, userId: otherId }), /not owned by you/)
    await fill(second)
    await assert.rejects(changeWeek({ ...request, userId }), isConflict)
    await changeWeek({ ...request, launchYear: third.isoYear, launchWeek: third.isoWeek, userId })
    const row = await readListing(database.sql, product.id)
    assert.deepEqual([row.week, row.launchWeek, row.launchStatus, row.tier], [third.isoWeek, third.isoWeek, "scheduled", "free"])
    assert.equal(await free(third), 1)
    assert.equal((await approve(product.id)).status, "approved")
    await database.sql`DELETE FROM admin_audit_log`
  })

  test("a maker can have three free launches waiting, and paying is never limited", async () => {
    const week = (index: number) => ({ launchYear: weeks[index].isoYear, launchWeek: weeks[index].isoWeek })
    const results = await Promise.allSettled(
      [0, 1, 2, 3, 4].map((index) => createProduct({ ...submission(), ...week(index) }))
    )
    assert.equal(results.filter(({ status }) => status === "fulfilled").length, MAX_FREE_LAUNCHES_WAITING)
    for (const result of results) {
      if (result.status === "rejected") {
        assert.equal(isConflict(result.reason), true)
        assert.match(result.reason.message, /3 free launches waiting, and the limit is 3/)
      }
    }

    const held = await createTool(submission({ awaitsPayment: true }))
    await assert.rejects(
      changeWeek({ itemType: "tool", itemId: held.id, userId, ...week(5) }),
      /the limit is 3/
    )
    const paymentId = await insertPayment(database.sql, { userId, status: "succeeded" })
    assert.equal((await createTool(submission({ paymentId }))).tier, "premium")
    await createProduct({ ...submission(), submitterId: otherId })

    await database.sql`UPDATE launches SET start_date = now() - interval '1 day'
      WHERE id = (SELECT id FROM launches WHERE submitter_id = ${userId} AND tier = 'free' AND launch_status = 'scheduled' LIMIT 1)`
    assert.equal((await createProduct({ ...submission(), ...week(5) })).tier, "free")
  })

  test("bookings already over the limit stay, and only new free ones are refused", async () => {
    for (let i = 0; i < 5; i++) {
      await insertListing(database.sql, { userId, year: third.isoYear, week: third.isoWeek })
    }
    const read = () => database.sql`SELECT * FROM launches ORDER BY id`
    const before = await read()
    await assert.rejects(createProduct(submission()), /You have 5 free launches waiting/)
    assert.deepEqual(await read(), before)
  })

  test("a maker can move a launch until it is live, free only to a week with free spots", async () => {
    await fill(second)
    const free1 = await createProduct(submission())
    for (const week of [first, third]) await createTool({ ...submission(), launchYear: week.isoYear, launchWeek: week.isoWeek })
    const move = (week: typeof first, extra = {}) =>
      changeWeek({ itemType: "product", itemId: free1.id, userId, launchYear: week.isoYear, launchWeek: week.isoWeek, ...extra })
    const read = () => readListing(database.sql, free1.id)

    await assert.rejects(move(second), isConflict)
    await assert.rejects(move(third, { userId: otherId }), /not owned by you/)
    await assert.rejects(move(third, { launchWeek: 30 }), /not available/)
    assert.equal((await read()).week, first.isoWeek)

    // At the limit of three, a booked launch can still move.
    await move(third)
    assert.deepEqual([(await read()).week, (await read()).launchWeek], [third.isoWeek, third.isoWeek])
    assert.deepEqual([await free(first), await free(third)], [1, 2])

    const paymentId = await insertPayment(database.sql, { userId, itemId: free1.id, requestedWeek: { year: second.isoYear, week: second.isoWeek } })
    await settle({ paymentId })
    await move(third)
    await move(second)
    assert.deepEqual([(await read()).tier, (await read()).launchWeek], ["premium", second.isoWeek])

    const started = new Date(second.startDate.getTime() + 1000)
    const last = weeks[5]
    await updateStatus({ itemType: "product", id: free1.id, status: "approved", reviewerId: otherId })
    await assert.rejects(move(last, { now: started }), /before the launch goes live/)
    await move(last, { now: new Date(second.startDate.getTime() - 1000) })
    assert.equal((await read()).launchWeek, last.isoWeek)
    await updateStatus({ itemType: "product", id: free1.id, status: "rejected", reviewerId: otherId })
    await assert.rejects(move(third), /before the launch goes live/)
    await database.sql`DELETE FROM admin_audit_log`
  })

  test("a free launch still in review after its week started counts as a new one when it moves", async () => {
    const late = await createProduct(submission())
    await database.sql`UPDATE launches SET start_date = now() - interval '1 day', launch_status = 'live'`
    for (const week of [first, second, third]) await createProduct({ ...submission(), launchYear: week.isoYear, launchWeek: week.isoWeek })
    const request = { itemType: "product" as const, itemId: late.id, userId, launchYear: third.isoYear, launchWeek: third.isoWeek }
    await assert.rejects(changeWeek(request), /the limit is 3/)
    await database.sql`UPDATE launches SET tier = 'premium' WHERE product_id <> ${late.id}`
    await changeWeek(request)
    assert.equal((await readListing(database.sql, late.id)).launchStatus, "scheduled")
  })

  test("simultaneous submissions never exceed the free limit", async () => {
    await fill(first, MAX_FREE_LAUNCHES_PER_WEEK - 1)

    const results = await Promise.allSettled([
      createProduct(submission()),
      createTool(submission()),
      createProduct(submission({ awaitsPayment: true })),
      createTool(submission({ awaitsPayment: true })),
    ])

    assert.equal(await free(first), MAX_FREE_LAUNCHES_PER_WEEK)
    const booked = results.filter((result) => result.status === "fulfilled").length
    assert.equal(booked, 3)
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
