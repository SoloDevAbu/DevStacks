import assert from "node:assert/strict"
import test, { after, before } from "node:test"
import { ITEM_KIND } from "@/constants/items"
import {
  escapeLikePattern,
  toCompactText,
  toWebsiteAddress,
} from "@/utils/search-text"
import { getCurrentWeek, shiftWeek } from "@/utils/iso-weeks"
import {
  createStoryDatabase,
  insertUser,
  SKIP_WITHOUT_DATABASE,
} from "./helpers/story-database"

test("a pasted website address is reduced to its host and path", () => {
  assert.equal(toWebsiteAddress(" https://www.Acme.io/?ref=x "), "acme.io")
  assert.equal(toWebsiteAddress("github.com/acme/app/"), "github.com/acme/app")
  assert.equal(toWebsiteAddress("acme"), null)
  assert.equal(toWebsiteAddress("acme vs. other"), null)
  assert.equal(toWebsiteAddress("..."), null)
})

test("spacing and wildcards are handled", () => {
  assert.equal(toCompactText("Live-Translate App"), "livetranslateapp")
  assert.equal(escapeLikePattern("100%_a\\b"), "100\\%\\_a\\\\b")
})

let database: Awaited<ReturnType<typeof createStoryDatabase>> | undefined
let makerId = ""
const databaseTest = (name: string, run: () => Promise<void>) =>
  test(name, { skip: SKIP_WITHOUT_DATABASE }, run)

const nextWeek = () => {
  const { year, week } = getCurrentWeek()
  return shiftWeek(year, week, 1)
}

interface Row {
  name: string
  website?: string
  votes?: number
  tagline?: string
  status?: string
  isUpcoming?: boolean
}

const insert = async (
  table: "tools" | "products",
  {
    name,
    website,
    votes = 0,
    tagline = "-",
    status = "approved",
    isUpcoming,
  }: Row
) => {
  const { sql } = database!
  const slug = `${table}-${name}`.toLowerCase().replace(/\W+/g, "-")
  const booking = isUpcoming ? nextWeek() : { year: null, week: null }
  const votesColumn = table === "tools" ? "upvotes_count" : "likes_count"
  await sql`
    INSERT INTO ${sql(table)}
      (submitter_id, slug, name, tagline, description, website_url, status, launch_year, launch_week, ${sql(votesColumn)})
    VALUES (${makerId}, ${slug}, ${name}, ${tagline}, '-', ${website ?? `https://${slug}.test`}, ${status},
      ${booking.year}, ${booking.week}, ${votes})`
}

before(async () => {
  if (SKIP_WITHOUT_DATABASE) return
  database = await createStoryDatabase()
  makerId = await insertUser(database.sql)
  for (const table of ["tools", "products"] as const) {
    await insert(table, { name: "Pixel", votes: 1 })
    await insert(table, { name: "Pixel Studio", votes: 50 })
    await insert(table, { name: "Big Pixel", votes: 90 })
    await insert(table, { name: "Loud", votes: 500, tagline: "A pixel editor" })
    await insert(table, {
      name: "Live Translate",
      website: "https://www.speak.app/en?x=1",
    })
    await insert(table, { name: "Pixel Soon", isUpcoming: true })
    await insert(table, { name: "Pixel Draft", status: "pending" })
    await insert(table, { name: "100% Free" })
    for (let i = 0; i < 25; i++) {
      await insert(table, { name: `Bulk ${i}`, tagline: "manyresults" })
    }
  }
})

after(async () => database?.drop())

const load = async () => {
  const [
    { getTools, countTools },
    { getProducts, countProducts },
    { searchListings },
  ] = await Promise.all([
    import("@/db/queries/tools/list"),
    import("@/db/queries/products/list"),
    import("@/db/queries/search/listings"),
  ])
  return {
    searchListings,
    lists: [
      { get: getTools, count: countTools },
      { get: getProducts, count: countProducts },
    ],
  }
}

const names = (rows: { name: string }[]) => rows.map(({ name }) => name)

databaseTest(
  "the closest name comes first, however many votes others have",
  async () => {
    const { lists } = await load()
    for (const { get } of lists) {
      assert.deepEqual(names(await get({ q: "pixel" })), [
        "Pixel",
        "Pixel Studio",
        "Big Pixel",
        "Loud",
      ])
    }
  }
)

databaseTest("a chosen sort still wins over the match", async () => {
  const { lists } = await load()
  for (const { get } of lists) {
    const [first] = await get({ q: "pixel", sortBy: "recent" })
    assert.equal(first.name, "Loud")
  }
})

databaseTest(
  "search labels upcoming launches and hides unapproved ones",
  async () => {
    const { searchListings, lists } = await load()
    for (const kind of Object.values(ITEM_KIND)) {
      const found = await searchListings(kind, "pixel s")
      assert.deepEqual(
        found.map(({ name, isUpcoming }) => [name, isUpcoming]),
        [
          ["Pixel Studio", false],
          ["Pixel Soon", true],
        ]
      )
      assert.deepEqual(
        names(await searchListings(kind, "pixel", { upcomingOnly: true })),
        ["Pixel Soon"]
      )
      assert.deepEqual(await searchListings(kind, "Pixel Draft"), [])
    }
    for (const { get } of lists) {
      assert.deepEqual(names(await get({ q: "Pixel Soon" })), [])
    }
  }
)

databaseTest(
  "a website address or different spacing finds the listing",
  async () => {
    const { searchListings } = await load()
    for (const query of [
      "speak.app",
      "https://www.speak.app/en",
      "www.speak.app",
      "livetranslate",
      "live-translate",
    ]) {
      const found = await searchListings(ITEM_KIND.PRODUCT, query)
      assert.deepEqual(names(found), ["Live Translate"], query)
    }
    const [exact] = await searchListings(ITEM_KIND.PRODUCT, "speak.app/en")
    assert.equal(exact.matchRank, 0)
  }
)

databaseTest("typed wildcards are plain text", async () => {
  const { searchListings } = await load()
  assert.deepEqual(names(await searchListings(ITEM_KIND.TOOL, "0%")), [
    "100% Free",
  ])
  assert.deepEqual(await searchListings(ITEM_KIND.TOOL, "p_xel"), [])
})

databaseTest("a long result list counts and pages past 20", async () => {
  const { lists } = await load()
  for (const { get, count } of lists) {
    assert.equal(await count({ q: "manyresults" }), 25)
    const [first, second] = await Promise.all([
      get({ q: "manyresults", page: 1 }),
      get({ q: "manyresults", page: 2 }),
    ])
    assert.equal(new Set([...first, ...second].map(({ id }) => id)).size, 25)
  }
})
