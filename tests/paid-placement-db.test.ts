import test, { after, before } from "node:test"
import assert from "node:assert/strict"
import { AsyncLocalStorage } from "node:async_hooks"

// Runs only against a disposable local database that already has the migrations applied:
//   PLACEMENT_TEST_DATABASE_URL=postgres://postgres:local@localhost:54329/placement_test
// Every table it touches is truncated, so any other host is refused.
const databaseUrl = process.env.PLACEMENT_TEST_DATABASE_URL
const isLocal =
  databaseUrl !== undefined &&
  ["localhost", "127.0.0.1"].includes(new URL(databaseUrl).hostname) &&
  new URL(databaseUrl).pathname.endsWith("_test")

if (databaseUrl && !isLocal) {
  throw new Error("PLACEMENT_TEST_DATABASE_URL must be a local *_test database")
}

const DAY_MS = 24 * 60 * 60 * 1000
const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS)
const PAGE_SIZE = 20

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
  const [
    { db },
    schema,
    { sql },
    { getProducts },
    { getTools },
    weekly,
    { getWeeklyPlacement },
    { getCurrentWeek, shiftWeek },
  ] = await Promise.all([
    import("@/db"),
    import("@/db/schema"),
    import("drizzle-orm"),
    import("@/db/queries/products/list"),
    import("@/db/queries/tools/list"),
    import("@/lib/launches/weekly-launches"),
    import("@/lib/badges/weekly-placement"),
    import("@/utils/iso-weeks"),
  ])
  return {
    db,
    schema,
    sql,
    getProducts,
    getTools,
    weekly,
    getWeeklyPlacement,
    getCurrentWeek,
    shiftWeek,
  }
}

type Modules = Awaited<ReturnType<typeof loadModules>>

const options = {
  skip: isLocal ? false : "PLACEMENT_TEST_DATABASE_URL not set",
}
let modules: Modules
let finishedWeek: { year: number; week: number }
let currentWeek: { year: number; week: number }

const listing = (slug: string, categoryId: string, extra: object = {}) => ({
  slug,
  name: slug,
  tagline: slug,
  description: slug,
  websiteUrl: `https://${slug}.example`,
  submitterId: "maker",
  categoryId,
  status: "approved" as const,
  launchDate: daysAgo(90),
  createdAt: daysAgo(90),
  ...extra,
})

before(async () => {
  if (!isLocal) return
  modules = await loadModules()
  const { db, schema, sql, getCurrentWeek, shiftWeek } = modules
  currentWeek = getCurrentWeek()
  finishedWeek = shiftWeek(currentWeek.year, currentWeek.week, -1)
  const finished = {
    launchYear: finishedWeek.year,
    launchWeek: finishedWeek.week,
    launchDate: daysAgo(8),
  }
  const current = {
    launchYear: currentWeek.year,
    launchWeek: currentWeek.week,
    launchDate: daysAgo(1),
  }

  await db.execute(sql`set client_min_messages = warning`)
  await db.execute(
    sql`truncate ${schema.payments}, ${schema.products}, ${schema.tools}, ${schema.categories}, ${schema.users} cascade`
  )
  await db
    .insert(schema.users)
    .values({ id: "maker", name: "Maker", email: "maker@example.com" })
  const [windowCategory, bulkCategory, weekCategory] = await db
    .insert(schema.categories)
    .values(["window", "bulk", "week"].map((slug) => ({ slug, name: slug })))
    .returning()

  const windowRows = [
    listing("free-popular", windowCategory.id),
    listing("launched-10", windowCategory.id, {
      tier: "premium",
      launchDate: daysAgo(10),
    }),
    listing("launched-40", windowCategory.id, {
      tier: "premium",
      launchDate: daysAgo(40),
    }),
    listing("plus-10", windowCategory.id, {
      tier: "premium+",
      launchDate: daysAgo(10),
    }),
    listing("paid-yesterday", windowCategory.id, {
      tier: "premium",
      launchDate: daysAgo(40),
    }),
    listing("paid-long-ago", windowCategory.id, {
      tier: "premium+",
      launchDate: daysAgo(60),
    }),
    listing("refunded", windowCategory.id, { launchDate: daysAgo(10) }),
    listing("refund-status", windowCategory.id, {
      tier: "premium",
      launchDate: daysAgo(40),
    }),
    listing("checkout-pending", windowCategory.id, {
      tier: "premium",
      launchDate: daysAgo(40),
    }),
    listing("undated-new", windowCategory.id, {
      tier: "premium",
      launchDate: null,
      createdAt: daysAgo(20),
    }),
    listing("undated-old", windowCategory.id, {
      tier: "premium",
      launchDate: null,
      createdAt: daysAgo(50),
    }),
  ]
  const votes = [100, 5, 90, 1, 3, 80, 70, 60, 50, 4, 40]
  const toolRows = await db
    .insert(schema.tools)
    .values(
      windowRows.map((row, i) => ({
        ...row,
        upvotesCount: votes[i],
        buildsCount: votes[i],
      }))
    )
    .returning({ id: schema.tools.id, slug: schema.tools.slug })
  const productRows = await db
    .insert(schema.products)
    .values(windowRows.map((row, i) => ({ ...row, likesCount: votes[i] })))
    .returning({ id: schema.products.id, slug: schema.products.slug })

  const paymentFor = (
    slug: string,
    status: "succeeded" | "refunded" | "pending",
    updatedAt: Date,
    tier: "premium" | "premium+" = "premium"
  ) =>
    [
      { toolId: toolRows.find((row) => row.slug === slug)?.id },
      { productId: productRows.find((row) => row.slug === slug)?.id },
    ].map((target) => ({
      ...target,
      userId: "maker",
      paymentType: "listing" as const,
      tier,
      amount: 1500,
      status,
      createdAt: daysAgo(60),
      updatedAt,
    }))
  await db
    .insert(schema.payments)
    .values([
      ...paymentFor("paid-yesterday", "succeeded", daysAgo(1)),
      ...paymentFor("paid-long-ago", "succeeded", daysAgo(60), "premium+"),
      ...paymentFor("refunded", "refunded", daysAgo(1)),
      ...paymentFor("refund-status", "refunded", daysAgo(1)),
      ...paymentFor("checkout-pending", "pending", daysAgo(1)),
    ])

  const bulk = Array.from({ length: 55 }, (_, i) =>
    listing(`bulk-${i}`, bulkCategory.id, {
      tier: i % 9 === 0 ? "premium+" : i % 7 === 0 ? "premium" : "free",
      launchDate: i % 2 === 0 ? daysAgo(5) : daysAgo(70),
    })
  )
  await db.insert(schema.tools).values(bulk)
  await db.insert(schema.products).values(bulk)

  await db.insert(schema.products).values([
    { ...listing("week-free-9", weekCategory.id, finished), likesCount: 9 },
    {
      ...listing("week-plus-1", weekCategory.id, {
        ...finished,
        tier: "premium+",
      }),
      likesCount: 1,
    },
    {
      ...listing("now-premium-7", weekCategory.id, {
        ...current,
        tier: "premium",
      }),
      likesCount: 7,
    },
    { ...listing("now-free-8", weekCategory.id, current), likesCount: 8 },
  ])
  await db.insert(schema.tools).values([
    {
      ...listing("week-premium-5", weekCategory.id, {
        ...finished,
        tier: "premium",
      }),
      upvotesCount: 5,
    },
    { ...listing("week-free-7", weekCategory.id, finished), upvotesCount: 7 },
    {
      ...listing("now-plus-2", weekCategory.id, {
        ...current,
        tier: "premium+",
      }),
      upvotesCount: 2,
    },
  ])
})

after(async () => {
  // The db proxy binds functions, which hides the client's own methods, so close the original.
  const { db } = globalThis as unknown as { db?: Modules["db"] }
  await db?.$client.end()
})

const EXPECTED_WINDOW = [
  ["plus-10", 11, true],
  ["launched-10", 8, true],
  ["undated-new", 9, true],
  ["paid-yesterday", 10, true],
  ["free-popular", 1, false],
  ["launched-40", 2, false],
  ["paid-long-ago", 3, false],
  ["refunded", 4, false],
  ["refund-status", 5, false],
  ["checkout-pending", 6, false],
  ["undated-old", 7, false],
]

test(
  "only listings launched or paid within the window are promoted",
  options,
  async () => {
    const { getProducts, getTools } = modules
    const filters = { category: "window", promotedFirst: true, limit: 50 }
    const lists = await Promise.all([
      getProducts(filters),
      getTools(filters),
      getTools({ ...filters, sortBy: "builds" }),
    ])
    for (const rows of lists) {
      assert.deepEqual(
        rows.map((row) => [row.slug, row.organicRank, row.isPromoted]),
        EXPECTED_WINDOW
      )
    }
  }
)

test(
  "without the flag the order is votes only and no placement fields are returned",
  options,
  async () => {
    const { getProducts, getTools } = modules
    for (const rows of await Promise.all([
      getProducts({ category: "window", limit: 50 }),
      getTools({ category: "window", limit: 50 }),
    ])) {
      assert.equal(rows[0].slug, "free-popular")
      assert.equal(rows.at(-1)?.slug, "plus-10")
      assert.ok(
        rows.every((row) => !("isPromoted" in row) && !("organicRank" in row))
      )
    }
  }
)

test(
  "pages never repeat or skip a listing when every vote count is tied",
  options,
  async () => {
    const { getProducts, getTools } = modules
    for (const promotedFirst of [true, false]) {
      for (const getPage of [getProducts, getTools]) {
        const pages = await Promise.all(
          [1, 2, 3].map((page) =>
            getPage({ category: "bulk", page, limit: PAGE_SIZE, promotedFirst })
          )
        )
        const rows = pages.flat()
        assert.deepEqual(
          pages.map((page) => page.length),
          [20, 20, 15]
        )
        assert.equal(new Set(rows.map(({ id }) => id)).size, 55)
        if (!promotedFirst) continue
        assert.deepEqual(
          rows.map(({ organicRank }) => organicRank).sort((a, b) => a! - b!),
          Array.from({ length: 55 }, (_, i) => i + 1)
        )
        const firstOrganic = rows.findIndex(({ isPromoted }) => !isPromoted)
        assert.ok(firstOrganic > 0)
        assert.ok(
          rows.slice(firstOrganic).every(({ isPromoted }) => !isPromoted)
        )
      }
    }
  }
)

test("weekly lists, winners and badges stay votes only", options, async () => {
  const { weekly, getWeeklyPlacement } = modules
  const { year, week } = finishedWeek
  const [launches, winners] = await Promise.all([
    weekly.getCachedWeeklyLaunches(year, week, 10),
    weekly.getCachedWeeklyWinners(year, week),
  ])
  const voteOrder = [
    "week-free-9",
    "week-free-7",
    "week-premium-5",
    "week-plus-1",
  ]
  assert.deepEqual(
    launches.map(({ slug }) => slug),
    voteOrder
  )
  assert.deepEqual(
    winners.map(({ slug }) => slug),
    voteOrder.slice(0, 3)
  )

  const placements = await Promise.all(
    launches.map((item) =>
      getWeeklyPlacement({ id: item.id, launchYear: year, launchWeek: week })
    )
  )
  assert.deepEqual(
    placements.map((placement) => placement?.rank),
    [1, 2, 3, undefined]
  )
})

test(
  "the featured sidebar lists Premium+ before Premium",
  options,
  async () => {
    const launches = await modules.weekly.getWeeklyPremiumLaunches(currentWeek)
    assert.deepEqual(
      launches.map(({ slug }) => slug),
      ["now-plus-2", "now-premium-7"]
    )
  }
)
