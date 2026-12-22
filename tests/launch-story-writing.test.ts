import test, { after, beforeEach } from "node:test"
import assert from "node:assert/strict"
import type { Tier } from "@/constants/plans"
import { countWords } from "@/utils/blog/story-text"
import {
  createStoryDatabase,
  insertListing,
  insertUser,
  modelAdditions,
  modelStory,
  SKIP_WITHOUT_DATABASE,
  startFakeModel,
} from "./helpers/story-database"

const DAY = 86_400_000
const NEXT_WEEK = new Date(Date.now() + 7 * DAY)
const LAST_WEEK = new Date(Date.now() - 7 * DAY)

test("launch stories are written, held and recovered", { skip: SKIP_WITHOUT_DATABASE }, async (t) => {
  const database = await createStoryDatabase()
  const model = await startFakeModel()
  const { sql } = database
  const { generateAndSaveLaunchBlog } = await import("@/lib/ai/launch-blog-service")
  const { getStoriesToReview } = await import("@/db/queries/admin/stories")
  let userId = ""

  const productWith = (tier: Tier, launchDate: Date | null = NEXT_WEEK) =>
    insertListing(sql, { userId, tier, launchDate })
  const write = (itemId: string, options: { forceRegenerate?: boolean; timeBudgetMs?: number } = {}) =>
    generateAndSaveLaunchBlog({ itemType: "product", itemId, ...options })
  const storyFor = async (itemId: string) => {
    const [row] = await sql`SELECT * FROM blogs WHERE product_id = ${itemId}`
    return row
  }
  const wordsIn = (row: Record<string, unknown>) => countWords(String(row.content))
  const replyWith = (words: number, slug?: string) => {
    model.state.reply = () => modelStory(words, slug)
  }

  beforeEach(async () => {
    await database.reset()
    userId = await insertUser(sql)
    model.state.calls = 0
    replyWith(900)
  })
  after(async () => {
    model.stop()
    await database.drop()
  })

  await t.test("a long enough Premium story is scheduled or published by itself", async () => {
    const upcoming = await productWith("premium")
    const launched = await productWith("premium", LAST_WEEK)
    assert.equal((await write(upcoming)).success, true)
    replyWith(900, "acme-second")
    assert.equal((await write(launched)).success, true)

    const row = await storyFor(upcoming)
    assert.equal(row.status, "scheduled")
    assert.equal(row.generation_status, "completed")
    assert.equal(row.reading_time_minutes, 5)
    assert.deepEqual([row.pros, row.cons, row.faqs], [[], [], []])
    assert.equal((await storyFor(launched)).status, "published")
    assert.deepEqual(await getStoriesToReview(), [])
  })

  await t.test("a Premium story that stays short waits as a draft", async () => {
    const id = await productWith("premium")
    replyWith(300)
    assert.equal((await write(id)).success, true)
    assert.equal(model.state.calls, 2)
    assert.equal((await storyFor(id)).status, "draft")
    const [entry] = await getStoriesToReview()
    assert.deepEqual([entry.reason, entry.words, entry.canPublish], ["draft", 300, true])
  })

  await t.test("extra passes stop once the promised length is reached or after two", async () => {
    const id = await productWith("premium+")
    model.state.reply = () =>
      model.state.calls === 1 ? modelStory(500) : modelAdditions(100)
    await write(id)
    assert.deepEqual([model.state.calls, wordsIn(await storyFor(id))], [3, 700])
  })

  await t.test("a second pass adds to the draft and is ignored when it fails", async () => {
    const longer = await productWith("premium")
    model.state.reply = () =>
      model.state.calls === 1 ? modelStory(300) : modelAdditions(500)
    await write(longer)
    assert.deepEqual(
      [wordsIn(await storyFor(longer)), (await storyFor(longer)).status],
      [800, "scheduled"]
    )

    model.state.calls = 0
    const failed = await productWith("premium")
    model.state.reply = () =>
      model.state.calls === 1 ? modelStory(300, "acme-other") : { status: 400, body: {} }
    await write(failed)
    assert.deepEqual(
      [wordsIn(await storyFor(failed)), (await storyFor(failed)).generation_status],
      [300, "completed"]
    )
  })

  await t.test("Premium+ is a draft however long it is, even after launch day", async () => {
    replyWith(1500)
    const id = await productWith("premium+", LAST_WEEK)
    await write(id)
    assert.equal((await storyFor(id)).status, "draft")
  })

  await t.test("regenerating keeps the address and does nothing without force", async () => {
    const id = await productWith("premium")
    await write(id)
    const { slug } = await storyFor(id)

    replyWith(1000, "a-new-address")
    await write(id)
    assert.equal(model.state.calls, 1)
    await write(id, { forceRegenerate: true })
    const row = await storyFor(id)
    assert.deepEqual([row.slug, wordsIn(row)], [slug, 1000])
  })

  await t.test("after an upgrade a short unpublished story is rewritten as a draft", async () => {
    const id = await productWith("premium")
    await write(id)
    await sql`UPDATE products SET tier = 'premium+' WHERE id = ${id}`
    replyWith(1400)
    await write(id)
    const row = await storyFor(id)
    assert.deepEqual([row.status, wordsIn(row)], ["draft", 1400])
  })

  await t.test("after an upgrade a long unpublished story is held, not rewritten", async () => {
    replyWith(1400)
    const id = await productWith("premium")
    await write(id)
    await sql`UPDATE products SET tier = 'premium+' WHERE id = ${id}`
    await write(id)
    assert.equal(model.state.calls, 1)
    assert.equal((await storyFor(id)).status, "draft")
  })

  await t.test("after an upgrade a live story stays live and is listed for review", async () => {
    const id = await productWith("premium", LAST_WEEK)
    await write(id)
    await sql`UPDATE products SET tier = 'premium+' WHERE id = ${id}`
    await write(id)
    assert.equal(model.state.calls, 1)
    assert.equal((await storyFor(id)).status, "published")
    const [entry] = await getStoriesToReview()
    assert.deepEqual([entry.reason, entry.isLive], ["short", true])
  })

  await t.test("an upgrade paid for during writing still ends as a draft", async () => {
    const id = await productWith("premium")
    model.state.reply = async () => {
      await sql`UPDATE products SET tier = 'premium+' WHERE id = ${id}`
      return modelStory(900)
    }
    await write(id)
    assert.equal((await storyFor(id)).status, "draft")
  })

  await t.test("a model that never answers is recorded as failed, and can be retried", async () => {
    const id = await productWith("premium+")
    model.state.reply = () => ({ stall: true })
    const started = Date.now()
    const result = await write(id, { timeBudgetMs: 1500 })
    assert.ok(Date.now() - started < 5000)
    assert.match(result.error ?? "", /too long/)

    const row = await storyFor(id)
    assert.deepEqual([row.generation_status, row.status], ["failed", "draft"])
    assert.equal((await getStoriesToReview())[0].reason, "failed")

    replyWith(1300)
    assert.equal((await write(id)).success, true)
    assert.equal((await storyFor(id)).generation_status, "completed")
  })

  await t.test("a failed rewrite keeps the live text", async () => {
    const id = await productWith("premium", LAST_WEEK)
    await write(id)
    model.state.reply = () => ({ status: 400, body: { error: { message: "bad" } } })
    const result = await write(id, { forceRegenerate: true })
    assert.match(result.error ?? "", /unavailable \(error 400\)/)
    const row = await storyFor(id)
    assert.deepEqual([row.status, wordsIn(row)], ["published", 900])
  })

  await t.test("a cut-off run is listed, and only then started again", async () => {
    const id = await productWith("premium+")
    replyWith(1300)
    await write(id)
    await sql`UPDATE blogs SET generation_status = 'generating', updated_at = now()`
    assert.match((await write(id, { forceRegenerate: true })).error ?? "", /already being written/)
    assert.deepEqual(await getStoriesToReview(), [])

    await sql`UPDATE blogs SET updated_at = now() - interval '4 minutes'`
    assert.equal((await getStoriesToReview())[0].reason, "stuck")
    assert.equal((await write(id)).success, true)
    assert.equal((await storyFor(id)).generation_status, "completed")
  })

  await t.test("two triggers at once write one story", async () => {
    const id = await productWith("premium")
    let answer = () => {}
    const refused = new Promise<void>((resolve) => (answer = resolve))
    model.state.reply = async () => {
      await refused
      return modelStory(900)
    }
    const runs = [write(id), write(id)]
    assert.match((await Promise.race(runs)).error ?? "", /already being written/)
    answer()
    const results = await Promise.all(runs)
    assert.equal(results.filter(({ success }) => success).length, 1)
    const [{ count }] = await sql`SELECT count(*)::int AS count FROM blogs`
    assert.equal(count, 1)
  })

  await t.test("a tool's story follows the same rules", async () => {
    const itemId = await insertListing(sql, {
      userId,
      tier: "premium+",
      launchDate: NEXT_WEEK,
      itemType: "tool",
    })
    replyWith(1300)
    const result = await generateAndSaveLaunchBlog({ itemType: "tool", itemId })
    assert.deepEqual([result.blog?.toolId, result.blog?.status], [itemId, "draft"])
    assert.deepEqual(
      (await getStoriesToReview()).map((entry) => [entry.itemType, entry.reason]),
      [["tool", "draft"]]
    )
  })

  await t.test("a free listing gets no story, and a paid one without a story is listed", async () => {
    const free = await productWith("free")
    assert.equal((await write(free)).success, false)
    assert.equal(await storyFor(free), undefined)

    const paid = await productWith("premium")
    const entries = await getStoriesToReview()
    assert.deepEqual(entries.map(({ itemId, reason }) => [itemId, reason]), [[paid, "not_started"]])
  })
})
