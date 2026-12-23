import test, { after, before } from "node:test"
import assert from "node:assert/strict"
import { AsyncLocalStorage } from "node:async_hooks"

// Runs only against a disposable local database that already has the migrations applied:
//   WINNERS_TEST_DATABASE_URL=postgres://postgres:local@localhost:54329/winners_test
// Every table it touches is truncated, so any other host is refused. It needs its own database:
// tests/paid-placement-db.test.ts truncates the same tables and runs at the same time.
const databaseUrl = process.env.WINNERS_TEST_DATABASE_URL
const isLocal =
  databaseUrl !== undefined &&
  ["localhost", "127.0.0.1"].includes(new URL(databaseUrl).hostname) &&
  new URL(databaseUrl).pathname.endsWith("_test")

if (databaseUrl && !isLocal) {
  throw new Error("WINNERS_TEST_DATABASE_URL must be a local *_test database")
}

const MONDAY = new Date("2026-12-14T03:00:00Z")
const WEEK = { launchYear: 2026, launchWeek: 50 }
const makeId = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`

const loadModules = async () => {
  process.env.DATABASE_URL = databaseUrl
  // unstable_cache needs these outside the Next.js runtime; this cache never stores anything.
  Object.assign(globalThis, {
    AsyncLocalStorage,
    __incrementalCache: {
      generateCacheKey: async (key: string) => key,
      get: async () => null,
      set: async () => undefined,
    },
  })
  const [{ db }, schema, { sql }, weekly, badges, podium, emails] =
    await Promise.all([
      import("@/db"),
      import("@/db/schema"),
      import("drizzle-orm"),
      import("@/lib/launches/weekly-launches"),
      import("@/lib/badges/weekly-placement"),
      import("@/lib/rankings/podium"),
      import("@/lib/email/weekly-winners"),
    ])
  return { db, schema, sql, ...weekly, ...badges, ...podium, ...emails }
}

type Modules = Awaited<ReturnType<typeof loadModules>>

const options = {
  skip: isLocal ? false : "WINNERS_TEST_DATABASE_URL not set",
}
let modules: Modules

const listing = (n: number, submitterId: string, createdAt: string) => ({
  id: makeId(n),
  slug: `item-${n}`,
  name: `Item ${n}`,
  tagline: "Tagline",
  description: "Description",
  websiteUrl: `https://item-${n}.example`,
  submitterId,
  status: "approved" as const,
  // Written as text because a JavaScript Date would drop the microseconds this test is about.
  createdAt: modules.sql`${createdAt}::timestamptz`,
  ...WEEK,
})

before(async () => {
  if (!isLocal) return
  modules = await loadModules()
  const { db, schema, sql } = modules
  await db.execute(sql`set client_min_messages = warning`)
  await db.execute(
    sql`truncate ${schema.products}, ${schema.tools}, ${schema.categories}, ${schema.users} cascade`
  )
  await db.insert(schema.users).values([
    { id: "maker", name: "Maker", email: "maker@example.test" },
    { id: "blank", name: "Blank", email: " " },
  ])
  await db.insert(schema.products).values([
    { ...listing(5, "maker", "2026-12-01 10:00:00.123900+00"), likesCount: 4 },
    { ...listing(6, "maker", "2026-12-01 10:00:00.123100+00"), likesCount: 4 },
    { ...listing(7, "maker", "2026-12-01 10:00:00.123500+00"), likesCount: 4 },
    { ...listing(8, "maker", "2026-12-01 10:00:00.123000+00"), likesCount: 4 },
    { ...listing(9, "blank", "2026-12-02 10:00:00+00"), likesCount: 6 },
  ])
  await db.insert(schema.tools).values([
    {
      ...listing(1, "maker", "2026-12-03 10:00:00+00"),
      submitterId: null,
      upvotesCount: 9,
    },
  ])
})

after(async () => {
  // The db proxy binds functions, which hides the client's own methods, so close the original.
  const { db } = globalThis as unknown as { db?: Modules["db"] }
  await db?.$client.end()
})

test(
  "a tie ranks the same with and without a limit, down to the microsecond",
  options,
  async () => {
    const { getWeeklyLaunches, getWeeklyPlacement, pickPodium } = modules
    const [top, all] = await Promise.all(
      [3, 120].map((limit) =>
        getWeeklyLaunches({ year: 2026, week: 50, limit })
      )
    )
    const expected = [1, 9, 5, 6, 7, 8].map((n) => `item-${n}`)
    assert.deepEqual(
      all.map(({ slug }) => slug),
      expected
    )
    assert.deepEqual(
      top.map(({ slug }) => slug),
      expected.slice(0, 3)
    )
    assert.deepEqual(pickPodium(top), pickPodium(all))

    const placements = await Promise.all(
      all.map(({ id }) => getWeeklyPlacement({ id, ...WEEK }))
    )
    assert.deepEqual(
      placements.map((placement) => placement?.rank),
      [1, 2, 3, undefined, undefined, undefined]
    )
  }
)

test(
  "the sidebar lists the same winners and leaves out listings without votes",
  options,
  async () => {
    const {
      db,
      schema,
      getCachedWeeklyWinners,
      getWeeklyLaunches,
      pickPodium,
    } = modules
    const podium = pickPodium(
      await getWeeklyLaunches({ year: 2026, week: 50, limit: 120 })
    )
    const winners = await getCachedWeeklyWinners(2026, 50)
    assert.deepEqual(
      winners.map(({ id }) => id),
      podium.map(({ item }) => item.id)
    )

    const quietWeek = { launchWeek: 49, launchYear: 2026 }
    await db.insert(schema.products).values([
      { ...listing(20, "maker", "2026-11-30 10:00:00+00"), ...quietWeek },
      {
        ...listing(21, "maker", "2026-11-30 11:00:00+00"),
        ...quietWeek,
        likesCount: 1,
      },
      {
        ...listing(22, "maker", "2026-11-23 10:00:00+00"),
        ...quietWeek,
        launchWeek: 48,
      },
    ])
    const [oneVoted, noneVoted] = await Promise.all([
      getCachedWeeklyWinners(2026, 49),
      getCachedWeeklyWinners(2026, 48),
    ])
    assert.deepEqual(
      oneVoted.map(({ slug }) => slug),
      ["item-21"]
    )
    assert.deepEqual(noneVoted, [])
  }
)

test(
  "only winners with a maker and an address are emailed",
  options,
  async (t) => {
    process.env.RESEND_API_KEY = "test-key"
    process.env.EMAIL_FROM = "LaunchNests <test@launchnests.test>"
    const fetchMock = t.mock.method(globalThis, "fetch", async () =>
      Response.json({ id: "ok" })
    )

    assert.deepEqual(await modules.sendWeeklyWinnerEmails(MONDAY), {
      attempted: 1,
      sent: 1,
      failed: 0,
    })
    assert.equal(fetchMock.mock.callCount(), 1)
    const [, init] = fetchMock.mock.calls[0].arguments as unknown as [
      string,
      RequestInit,
    ]
    const { to, template } = JSON.parse(String(init.body))
    assert.deepEqual(to, ["maker@example.test"])
    assert.equal(template.variables.LISTING_NAME, "Item 5")
    assert.equal(template.variables.RANK_LABEL, "#3")
  }
)
