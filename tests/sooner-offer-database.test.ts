import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { randomUUID } from "node:crypto"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { after, before, beforeEach, describe, mock, test } from "node:test"
import {
  SKIP_WITHOUT_DATABASE,
  createTestDatabase,
  insertListing,
  insertPayment,
  insertUser,
} from "./helpers/test-database"
import { MAX_FREE_LAUNCHES_PER_WEEK } from "@/constants/launches"
import { getUpcomingLaunchWeeks } from "@/utils/iso-weeks"

const upcoming = getUpcomingLaunchWeeks().map(({ isoYear, isoWeek }) => ({
  year: isoYear,
  week: isoWeek,
}))
// The second week always starts more than 48 hours from now.
const [openWeek, fullWeek, , bookedWeek] = upcoming

describe("launch sooner offers from the database", { skip: SKIP_WITHOUT_DATABASE }, () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>
  let offers: typeof import("@/db/queries/launches/sooner-offers")
  let userProducts: typeof import("@/db/queries/users/get-user-products")
  let userTools: typeof import("@/db/queries/users/get-user-tools")
  let app: typeof import("@/db")["db"]
  let userId: string

  before(async () => {
    database = await createTestDatabase()
    offers = await import("@/db/queries/launches/sooner-offers")
    userProducts = await import("@/db/queries/users/get-user-products")
    userTools = await import("@/db/queries/users/get-user-tools")
    app = (await import("@/db")).db
    await app.execute("select 1")
  })
  after(() => database?.drop())
  beforeEach(async () => {
    await database.reset()
    userId = await insertUser(database.sql)
    const filler = await insertUser(database.sql)
    await Promise.all(
      Array.from({ length: MAX_FREE_LAUNCHES_PER_WEEK }, () =>
        insertListing(database.sql, { userId: filler, ...fullWeek, status: "approved" })
      )
    )
  })

  test("the dashboard adds the offer to products and tools that have one", async () => {
    const queued = await insertListing(database.sql, { userId, ...bookedWeek })
    const soonest = await insertListing(database.sql, { userId, ...openWeek })
    const paid = await insertListing(database.sql, { userId, ...bookedWeek, tier: "premium" })
    const tool = await insertListing(database.sql, { userId, itemType: "tool", ...bookedWeek })

    const products = await userProducts.getUserProducts(userId)
    assert.deepEqual(
      Object.fromEntries(products.map(({ id, soonerWeek }) => [id, soonerWeek])),
      { [queued]: fullWeek, [soonest]: null, [paid]: null }
    )
    const [found] = await userTools.getUserTools(userId)
    assert.equal(found.id, tool)
    assert.deepEqual(found.soonerWeek, fullWeek)
  })

  test("no offer while the newest payment is open, for a product or a tool", async () => {
    const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000)
    const add = async (
      itemType: "product" | "tool",
      paid: { status: string; minutes: number }[]
    ) => {
      const itemId = await insertListing(database.sql, { userId, itemType, ...bookedWeek })
      for (const { status, minutes } of paid) {
        await insertPayment(database.sql, {
          userId,
          itemId,
          itemType,
          status,
          createdAt: minutesAgo(minutes),
        })
      }
      return itemId
    }
    const open = await add("product", [{ status: "pending", minutes: 5 }])
    const reopened = await add("product", [
      { status: "failed", minutes: 20 },
      { status: "pending", minutes: 2 },
    ])
    const failed = await add("product", [
      { status: "pending", minutes: 20 },
      { status: "failed", minutes: 2 },
    ])
    const abandoned = await add("product", [{ status: "pending", minutes: 61 }])
    const untouched = await add("product", [])
    const openTool = await add("tool", [{ status: "pending", minutes: 5 }])

    const products = await userProducts.getUserProducts(userId)
    assert.deepEqual(
      Object.fromEntries(products.map(({ id, soonerWeek }) => [id, soonerWeek])),
      {
        [open]: null,
        [reopened]: null,
        [failed]: fullWeek,
        [abandoned]: fullWeek,
        [untouched]: fullWeek,
      }
    )
    const [found] = await userTools.getUserTools(userId)
    assert.equal(found.id, openTool)
    assert.equal(found.soonerWeek, null)
  })

  test("availability and payments are read once for a list, and never when nothing could have an offer", async () => {
    const instance = (
      globalThis as unknown as {
        db: { select: () => unknown; selectDistinctOn: () => unknown }
      }
    ).db
    const select = mock.method(instance, "select")
    const payments = mock.method(instance, "selectDistinctOn")
    try {
      const listing = {
        id: randomUUID(),
        tier: "free",
        status: "pending",
        launchYear: bookedWeek.year,
        launchWeek: bookedWeek.week,
      }
      const none = await offers.findSoonerOffers([{ ...listing, tier: "premium" }])
      assert.equal(none.size, 0)
      assert.equal(select.mock.callCount(), 0)
      assert.equal(payments.mock.callCount(), 0)

      const found = await offers.findSoonerOffers([listing, { ...listing, id: randomUUID() }])
      assert.equal(found.size, 2)
      assert.equal(select.mock.callCount(), 1)
      assert.equal(payments.mock.callCount(), 1)

      select.mock.mockImplementation(() => {
        throw new Error("database is away")
      })
      const error = mock.method(console, "error", () => {})
      assert.equal((await offers.findSoonerOffers([listing])).size, 0)
      error.mock.restore()
    } finally {
      select.mock.restore()
      payments.mock.restore()
    }
  })

  test("the script prints counts by default and writes rows only with --out", async () => {
    await insertListing(database.sql, { userId, ...bookedWeek })
    await insertListing(database.sql, { userId, itemType: "tool", ...bookedWeek })
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), "queued-makers-"))
    const run = (...args: string[]) =>
      execFileSync(
        process.execPath,
        ["--import", "tsx", "scripts/queued-makers.ts", ...args],
        { env: process.env, encoding: "utf8", stdio: "pipe" }
      )
    try {
      const printed = run()
      assert.match(printed, /Makers with an earlier paid week to offer: 1/)
      assert.match(printed, /Nothing was written/)
      assert.ok(!printed.includes("@"), printed)

      const file = path.join(folder, "makers.csv")
      const saved = run("--out", file)
      assert.ok(!saved.includes("@"), saved)
      const lines = fs.readFileSync(file, "utf8").trim().split("\r\n")
      assert.equal(lines.length, 2)
      assert.ok(lines[1].startsWith(`"${userId}@example.test","Maker","Item",`))
      assert.throws(() => run("--out", file), /EEXIST|already exists/)
    } finally {
      fs.rmSync(folder, { recursive: true, force: true })
    }
  })
})
