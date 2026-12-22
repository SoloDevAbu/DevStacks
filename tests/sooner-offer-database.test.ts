import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { after, before, beforeEach, describe, mock, test } from "node:test"
import {
  SKIP_WITHOUT_DATABASE,
  createTestDatabase,
  insertListing,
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

  test("availability is read once for a list, and never when nothing could have an offer", async () => {
    const instance = (globalThis as unknown as { db: { select: () => unknown } }).db
    const select = mock.method(instance, "select")
    try {
      const listing = {
        id: "a",
        tier: "free",
        status: "pending",
        launchYear: bookedWeek.year,
        launchWeek: bookedWeek.week,
      }
      const none = await offers.findSoonerOffers([{ ...listing, tier: "premium" }])
      assert.equal(none.size, 0)
      assert.equal(select.mock.callCount(), 0)

      const found = await offers.findSoonerOffers([listing, { ...listing, id: "b" }])
      assert.equal(found.size, 2)
      assert.equal(select.mock.callCount(), 1)

      select.mock.mockImplementation(() => {
        throw new Error("database is away")
      })
      const error = mock.method(console, "error", () => {})
      assert.equal((await offers.findSoonerOffers([listing])).size, 0)
      error.mock.restore()
    } finally {
      select.mock.restore()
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
