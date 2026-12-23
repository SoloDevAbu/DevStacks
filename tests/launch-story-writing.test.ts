import test, { after, beforeEach } from "node:test"
import assert from "node:assert/strict"
import { CLAIM_REASON, CLAIM_RESOLUTION_ACTION } from "@/constants/claims"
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
  const { getStoriesToReview, publishStory } = await import("@/db/queries/admin/stories")
  const { resolveAdminClaim } = await import("@/db/queries/admin/claims")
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
    const [entry] = await getStoriesToReview()
    assert.deepEqual([entry.reason, entry.canPublish], ["draft", true])
    assert.match(entry.error ?? "", /cut off/)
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

  await t.test("hostile text from a maker's page is saved without HTML, links or testimonials", async () => {
    const id = await productWith("premium")
    const bad = '<img src=x onerror=alert(1)>Acme deploys [apps](https://evil.test). "It saved us ten hours every week." — Jane Doe'
    model.state.reply = () =>
      modelStory(900, undefined, {
        metaDescription: bad,
        excerpt: bad,
        verdictSummary: '"It saved us ten hours every week." — Jane Doe',
        pros: [bad, "<b>Fast</b>"],
        cons: ['"It saved us ten hours every week." — Jane Doe'],
        faqs: [{ question: "Is it <i>free</i>?", answer: bad }],
        contentMarkdown: `# Acme\n\n## What it is\n\n<script>alert(1)</script>\n\n${bad}\n\nSee [the site](http://acme.test/docs) and https://evil.test/x.\n\n${Array(900).fill("word").join(" ")}`,
      })
    await write(id)

    const row = await storyFor(id)
    assert.equal(row.status, "scheduled")
    assert.doesNotMatch(JSON.stringify(row), /<|onerror|alert|https:|Jane|ten hours/)
    assert.deepEqual(
      [row.excerpt, row.meta_description, row.verdict_summary, row.pros, row.cons, row.faqs],
      [
        "Acme deploys apps.",
        "Acme deploys apps.",
        "Acme deploys apps.",
        ["Acme deploys apps.", "Fast"],
        [],
        [{ question: "Is it free?", answer: "Acme deploys apps." }],
      ]
    )
    assert.match(row.content, /See \[the site\]\(http:\/\/acme\.test\/docs\) and evil\.test\/x\./)
  })

  await t.test("a Premium story with a long quotation left in any field waits as a draft", async () => {
    const id = await productWith("premium", LAST_WEEK)
    model.state.reply = () =>
      modelStory(900, undefined, {
        excerpt: 'Known for "the tool that made our whole team faster than ever".',
      })
    await write(id)
    assert.equal((await storyFor(id)).status, "draft")
    const [entry] = await getStoriesToReview()
    assert.deepEqual([entry.reason, entry.hasQuotation], ["draft", true])
  })

  await t.test("a quotation with only a name beside it is kept and holds the story, in every field", async () => {
    const quote = 'Sales Analysis: "Which of our top customers churned?"'
    const fields = [
      { title: quote },
      { metaTitle: quote },
      { metaDescription: quote },
      { excerpt: quote },
      { verdictSummary: quote },
      { pros: ["Fast", quote] },
      { cons: [quote] },
      { faqs: [{ question: "What can I ask?", answer: quote }] },
      { faqs: [{ question: quote, answer: "Yes." }] },
      { contentMarkdown: `## What it is\n\n${"word ".repeat(900)}\n\n- ${quote}` },
    ]
    for (const field of fields) {
      const id = await productWith("premium", LAST_WEEK)
      model.state.reply = () => modelStory(900, id, field)
      await write(id)
      const story = await storyFor(id)
      const label = JSON.stringify(field).slice(0, 60)
      assert.equal(story.status, "draft", label)
      assert.ok(JSON.stringify(story).includes("Which of our top customers churned?"), label)
      const entry = (await getStoriesToReview()).find(({ itemId }) => itemId === id)
      assert.deepEqual([entry?.reason, entry?.hasQuotation], ["draft", true], label)
    }
  })

  await t.test("a listing rejected or deleted during writing gets a draft", async () => {
    for (const change of [{ status: "rejected" }, { is_deleted: true }]) {
      const id = await productWith("premium", LAST_WEEK)
      model.state.reply = async () => {
        await sql`UPDATE products SET ${sql(change)} WHERE id = ${id}`
        return modelStory(900, id)
      }
      await write(id)
      assert.equal((await storyFor(id)).status, "draft")
    }
  })

  await t.test("an archived story is never overwritten", async () => {
    const id = await productWith("premium", LAST_WEEK)
    model.state.reply = async () => {
      await sql`UPDATE blogs SET status = 'archived' WHERE product_id = ${id}`
      return modelStory(900)
    }
    assert.match((await write(id)).error ?? "", /changed while it was written/)
    const row = await storyFor(id)
    assert.deepEqual([row.status, wordsIn(row) < 100], ["archived", true])

    model.state.calls = 0
    assert.match((await write(id, { forceRegenerate: true })).error ?? "", /archived/)
    assert.deepEqual([model.state.calls, await storyFor(id)], [0, row])
  })

  await t.test("a failed rewrite leaves a finished draft publishable", async () => {
    const id = await productWith("premium+", LAST_WEEK)
    replyWith(1300)
    await write(id)
    model.state.reply = () => ({ status: 400, body: {} })
    await write(id, { forceRegenerate: true })

    const [entry] = await getStoriesToReview()
    assert.deepEqual([entry.reason, entry.canPublish, entry.words], ["draft", true, 1300])
    assert.match(entry.error ?? "", /last rewrite failed.*unavailable \(error 400\).*kept/i)

    await sql`UPDATE blogs SET generation_status = 'generating', updated_at = now() - interval '4 minutes'`
    const [cutOff] = await getStoriesToReview()
    assert.deepEqual([cutOff.reason, cutOff.canPublish], ["draft", true])
    const result = await publishStory(
      { itemType: "product", itemId: id },
      { adminId: userId, version: cutOff.version! }
    )
    assert.equal(result.success, true)
    const row = await storyFor(id)
    assert.deepEqual([row.status, row.generation_status, row.generation_error], ["published", "completed", null])
    assert.deepEqual(await getStoriesToReview(), [])
  })

  await t.test("an upgrade during a rewrite that fails still holds the earlier text", async () => {
    const id = await productWith("premium")
    await write(id)
    model.state.reply = async () => {
      await sql`UPDATE products SET tier = 'premium+' WHERE id = ${id}`
      return { status: 400, body: {} }
    }
    await write(id, { forceRegenerate: true })
    const row = await storyFor(id)
    assert.deepEqual([row.status, row.generation_status, wordsIn(row)], ["draft", "failed", 900])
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

  await t.test("a seeded tool gets no story, even when forced", async () => {
    for (const tier of ["premium", "premium+"] as const) {
      const itemId = await insertListing(sql, {
        userId: null,
        tier,
        launchDate: LAST_WEEK,
        itemType: "tool",
      })
      for (const forceRegenerate of [false, true]) {
        const result = await generateAndSaveLaunchBlog({ itemType: "tool", itemId, forceRegenerate })
        assert.equal(result.success, false)
        assert.match(result.error ?? "", /LaunchNests added this listing/)
      }
    }
    const [{ count }] = await sql`SELECT count(*)::int AS count FROM blogs`
    assert.deepEqual([count, model.state.calls], [0, 0])
  })

  await t.test("a seeded tool is listed and written once a company has claimed it", async () => {
    const itemId = await insertListing(sql, {
      userId: null,
      tier: "premium",
      launchDate: LAST_WEEK,
      itemType: "tool",
    })
    const [user] = await sql`UPDATE users SET email_verified = true WHERE id = ${userId} RETURNING email`
    const [claim] = await sql`
      INSERT INTO listing_claims (item_type, tool_id, website_url, normalized_website_url,
        reporter_user_id, reporter_email, reason, proof_details)
      VALUES ('tool', ${itemId}, 'http://acme.test', 'acme.test', ${userId}, ${user.email}, ${CLAIM_REASON.OWNERSHIP_CLAIM}, 'Ours')
      RETURNING id`
    await resolveAdminClaim({
      id: claim.id,
      action: CLAIM_RESOLUTION_ACTION.TRANSFER_OWNERSHIP,
      adminId: userId,
    })

    const [entry] = await getStoriesToReview()
    assert.deepEqual([entry.itemId, entry.reason, entry.canWrite], [itemId, "not_started", true])
    const result = await generateAndSaveLaunchBlog({ itemType: "tool", itemId })
    assert.deepEqual([result.blog?.status, result.blog?.submitterId], ["published", userId])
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
