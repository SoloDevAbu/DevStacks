import test, { after, beforeEach } from "node:test"
import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { NextRequest } from "next/server"
import { BLOG_PLACEHOLDER_CONTENT } from "@/constants/blog"
import type { Tier } from "@/constants/plans"
import {
  createStoryDatabase,
  insertListing,
  insertUser,
  SKIP_WITHOUT_DATABASE,
} from "./helpers/story-database"

const DAY = 86_400_000
const NEXT_WEEK = new Date(Date.now() + 7 * DAY)
const LAST_WEEK = new Date(Date.now() - 7 * DAY)
const SECRET = "unapproved sentence"
const LONG = `## What it is\n\n${Array(1300).fill("word").join(" ")}`

test("publishing and privacy of launch stories", { skip: SKIP_WITHOUT_DATABASE }, async (t) => {
  const database = await createStoryDatabase()
  const { sql } = database
  const { getStoriesToReview, moveStoryToReview, publishStory } = await import("@/db/queries/admin/stories")
  const { getStoryAddress } = await import("@/db/queries/blogs/story-address")
  const { getAdminPendingCounts } = await import("@/db/queries/admin/overview")
  const {
    getBlogBySlug,
    getLiveBlogForItem,
    getLiveBlogPathsForItems,
    getSimilarBlogs,
    listPublishedBlogs,
  } = await import("@/db/queries/blogs")
  let userId = ""

  const insertStory = async (
    itemId: string,
    values: { status?: string; generationStatus?: string; publishedAt?: Date; content?: string } = {}
  ) => {
    const [row] = await sql`
      INSERT INTO blogs (slug, title, meta_title, meta_description, excerpt, content, item_type,
        product_id, submitter_id, status, generation_status, published_at)
      VALUES (${`story-${randomUUID()}`}, 'Acme', 'Acme', 'Acme', 'Acme', ${values.content ?? SECRET},
        'product', ${itemId}, ${userId}, ${values.status ?? "draft"},
        ${values.generationStatus ?? "completed"}, ${values.publishedAt ?? LAST_WEEK})
      RETURNING *`
    return row
  }
  const draftFor = async (
    listing: { tier?: Tier; launchDate?: Date | null; status?: string; isDeleted?: boolean } = {},
    story: Parameters<typeof insertStory>[1] = {}
  ) => {
    const itemId = await insertListing(sql, {
      userId,
      tier: "premium+",
      launchDate: LAST_WEEK,
      ...listing,
    })
    const row = await insertStory(itemId, story)
    return { itemId, slug: row.slug as string, version: (row.updated_at as Date).toISOString() }
  }
  // A tool we added ourselves: it has no submitter.
  const seededTool = async (
    tier: Tier,
    story?: { status?: string; generationStatus?: string; content?: string }
  ) => {
    const launchDate = story?.status === "scheduled" ? NEXT_WEEK : LAST_WEEK
    const itemId = await insertListing(sql, { userId: null, tier, launchDate, itemType: "tool" })
    if (!story) return itemId
    await sql`
      INSERT INTO blogs (slug, title, meta_title, meta_description, excerpt, content, item_type,
        tool_id, status, generation_status, published_at, updated_at)
      VALUES (${`story-${randomUUID()}`}, 'Acme', 'Acme', 'Acme', 'Acme', ${story.content ?? SECRET},
        'tool', ${itemId}, ${story.status ?? "draft"}, ${story.generationStatus ?? "completed"},
        ${launchDate}, now() - interval '4 minutes')`
    return itemId
  }
  const publish = ({ itemId, version }: { itemId: string; version: string }) =>
    publishStory({ itemType: "product", itemId }, { adminId: userId, version })
  const moveBack = ({ itemId, version }: { itemId: string; version: string }) =>
    moveStoryToReview({ itemType: "product", itemId }, { adminId: userId, version })
  const versionOf = async (itemId: string) => {
    const [row] = await sql`SELECT updated_at FROM blogs WHERE product_id = ${itemId}`
    return (row.updated_at as Date).toISOString()
  }
  const statusOf = async (itemId: string) => {
    const [row] = await sql`SELECT status, published_at FROM blogs WHERE product_id = ${itemId}`
    return row
  }

  beforeEach(async () => {
    await database.reset()
    userId = await insertUser(sql)
  })
  after(database.drop)

  await t.test("a launched draft goes live and the approval is logged", async () => {
    const draft = await draftFor()
    assert.equal((await publish(draft)).success, true)
    assert.equal((await statusOf(draft.itemId)).status, "published")
    assert.ok(await getBlogBySlug(draft.slug))

    const log = await sql`SELECT action, target_id, metadata FROM admin_audit_log`
    assert.equal(log.length, 1)
    assert.deepEqual(
      [log[0].action, log[0].target_id, log[0].metadata.tier],
      ["blog.published", draft.itemId, "premium+"]
    )
  })

  await t.test("a draft for a later launch is scheduled for the listing's own date", async () => {
    const draft = await draftFor({ launchDate: NEXT_WEEK })
    await publish(draft)
    const row = await statusOf(draft.itemId)
    assert.equal(row.status, "scheduled")
    assert.equal(row.published_at.getTime(), NEXT_WEEK.getTime())
    assert.equal(await getBlogBySlug(draft.slug), null)
  })

  await t.test("only a finished draft of an approved paid listing can be published", async () => {
    const refused = [
      await draftFor({ status: "pending" }),
      await draftFor({ status: "rejected" }),
      await draftFor({ isDeleted: true }),
      await draftFor({ tier: "free" }),
      await draftFor({}, { generationStatus: "generating" }),
      await draftFor({}, { status: "published" }),
      await draftFor({}, { status: "archived" }),
      { ...(await draftFor()), version: LAST_WEEK.toISOString() },
    ]
    for (const draft of refused) {
      const before = await statusOf(draft.itemId)
      const result = await publish(draft)
      assert.equal(result.success ? "published" : result.status, 409)
      assert.deepEqual(await statusOf(draft.itemId), before)
    }
    const missing = await publish({ itemId: randomUUID(), version: LAST_WEEK.toISOString() })
    assert.equal(missing.success ? "published" : missing.status, 404)
    const [{ count }] = await sql`SELECT count(*)::int AS count FROM admin_audit_log`
    assert.equal(count, 0)
  })

  await t.test("an approved story leaves the list unless it is too short", async () => {
    const long = await draftFor({}, { content: Array(1300).fill("word").join(" ") })
    const short = await draftFor()
    await publish(long)
    await publish(short)
    const entries = await getStoriesToReview()
    assert.deepEqual(entries.map(({ itemId, reason }) => [itemId, reason]), [[short.itemId, "short"]])
  })

  await t.test("a scheduled or live story goes back to review, and its approval ends", async () => {
    const scheduled = await draftFor(
      { launchDate: NEXT_WEEK },
      { status: "scheduled", publishedAt: NEXT_WEEK, content: LONG }
    )
    const live = await draftFor({}, { status: "published", content: LONG })
    const failed = await draftFor({}, { status: "published", generationStatus: "failed" })
    assert.ok(await getBlogBySlug(live.slug))

    for (const story of [scheduled, live, failed]) {
      assert.equal((await moveBack(story)).success, true)
      assert.equal((await statusOf(story.itemId)).status, "draft")
      assert.equal(await getBlogBySlug(story.slug), null)
    }
    const log = await sql`SELECT action, metadata FROM admin_audit_log ORDER BY created_at`
    assert.deepEqual(
      log.map(({ action, metadata }) => [action, metadata.wasLive]),
      [["blog.moved_to_review", false], ["blog.moved_to_review", true], ["blog.moved_to_review", true]]
    )

    // Approved, taken back, then scheduled by something other than an approval.
    await publish({ ...scheduled, version: await versionOf(scheduled.itemId) })
    const reasonFor = async () =>
      (await getStoriesToReview()).find(({ itemId }) => itemId === scheduled.itemId)?.reason
    assert.equal(await reasonFor(), undefined)
    await moveBack({ ...scheduled, version: await versionOf(scheduled.itemId) })
    assert.equal(await reasonFor(), "draft")
    await sql`UPDATE blogs SET status = 'scheduled' WHERE product_id = ${scheduled.itemId}`
    assert.equal(await reasonFor(), "unapproved")
  })

  await t.test("only a released, settled and unchanged story can go back to review", async () => {
    const refused = [
      await draftFor(),
      await draftFor({}, { status: "archived" }),
      await draftFor({}, { status: "published", generationStatus: "generating" }),
      { ...(await draftFor({}, { status: "published" })), version: LAST_WEEK.toISOString() },
    ]
    for (const story of refused) {
      const before = await statusOf(story.itemId)
      const result = await moveBack(story)
      assert.equal(result.success ? "moved" : result.status, 409)
      assert.deepEqual(await statusOf(story.itemId), before)
    }
    const missing = await moveBack({ itemId: randomUUID(), version: LAST_WEEK.toISOString() })
    assert.equal(missing.success ? "moved" : missing.status, 404)
  })

  await t.test("the list puts what goes live unapproved first, with old text and refunds", async () => {
    const scheduled = { status: "scheduled", publishedAt: NEXT_WEEK }
    const upcoming = { launchDate: NEXT_WEEK }
    const draft = await draftFor()
    const refundedDraft = await draftFor({ tier: "free" })
    const refunded = await draftFor({ tier: "free" }, { status: "published" })
    const old = await draftFor(
      { ...upcoming, tier: "premium" },
      { ...scheduled, content: "## Executive Summary & Quick Verdict\n\nOld" }
    )
    await draftFor({ ...upcoming, tier: "premium" }, { ...scheduled, content: LONG })
    const unapproved = await draftFor(upcoming, { ...scheduled, generationStatus: "failed" })

    const entries = await getStoriesToReview()
    assert.deepEqual(
      entries.map(({ itemId, reason, canMoveToReview }) => [itemId, reason, canMoveToReview]),
      [
        [unapproved.itemId, "unapproved", true],
        [old.itemId, "old_text", true],
        [refunded.itemId, "plan_ended", true],
        [draft.itemId, "draft", false],
      ]
    )

    await moveBack(refunded)
    const after = await getStoriesToReview()
    assert.ok(!after.some(({ itemId }) => itemId === refunded.itemId))
    assert.equal((await publish(refundedDraft)).success, false)
  })

  await t.test("a live Premium+ story is listed only while it is too short", async () => {
    const live = { status: "published" }
    const words = (count: number) => Array(count).fill("word").join(" ")
    const short = [
      { ...live, content: words(1100) },
      { ...live, content: `${words(300)}\n\n\`\`\`\n${words(2000)}\n\`\`\`` },
      { ...live, content: `${words(300)}\n\n${"<br> ".repeat(2000)}` },
    ]
    const listed = await Promise.all(short.map((story) => draftFor({}, story)))
    for (const count of [1300, 1600]) await draftFor({}, { ...live, content: words(count) })
    await draftFor({}, { status: "scheduled", publishedAt: LAST_WEEK, content: words(1600) })
    const cutOff = await draftFor(
      {},
      { ...live, generationStatus: "failed", content: words(1600) }
    )

    const entries = await getStoriesToReview()
    assert.deepEqual(
      new Map(entries.map(({ itemId, reason }) => [itemId, reason])),
      new Map([
        ...listed.map(({ itemId }) => [itemId, "short"] as const),
        [cutOff.itemId, "failed"],
      ])
    )
    assert.equal((await getAdminPendingCounts()).stories, 4)
  })

  await t.test("a story's address says whether it is live, and a placeholder has none", async () => {
    const addressOf = ({ itemId }: { itemId: string }) =>
      getStoryAddress({ itemType: "product", itemId })
    const live = await draftFor({}, { status: "published" })
    const draft = await draftFor()
    const waiting = await draftFor({}, { status: "scheduled", publishedAt: NEXT_WEEK })
    const placeholder = await draftFor({}, { content: BLOG_PLACEHOLDER_CONTENT })

    assert.deepEqual(await addressOf(live), { slug: live.slug, isLive: true })
    assert.deepEqual(await addressOf(draft), { slug: draft.slug, isLive: false })
    assert.deepEqual(await addressOf(waiting), { slug: waiting.slug, isLive: false })
    assert.equal(await addressOf(placeholder), null)
  })

  await t.test("the menu counts pending listings of both kinds", async () => {
    const listing = { userId, tier: "free", launchDate: NEXT_WEEK, status: "pending" } as const
    await insertListing(sql, listing)
    await insertListing(sql, { ...listing, itemType: "tool" })
    await insertListing(sql, { ...listing, isDeleted: true })
    await insertListing(sql, { ...listing, status: "approved" })
    assert.deepEqual(await getAdminPendingCounts(), {
      submissions: 2,
      stories: 0,
      edits: 0,
      claims: 0,
      rewards: 0,
    })
  })

  await t.test("a seeded tool with no public story is not listed or counted", async () => {
    await seededTool("premium")
    await seededTool("premium+")
    await seededTool("premium", {
      generationStatus: "generating",
      content: BLOG_PLACEHOLDER_CONTENT,
    })
    await seededTool("premium+", { generationStatus: "failed", content: BLOG_PLACEHOLDER_CONTENT })
    await seededTool("premium", { content: LONG })

    assert.deepEqual(await getStoriesToReview(), [])
    assert.equal((await getAdminPendingCounts()).stories, 0)
  })

  await t.test("a user's Premium listing is listed without a payment, and so is a stuck story", async () => {
    await seededTool("premium")
    const listing = { userId, tier: "premium", launchDate: LAST_WEEK } as const
    const product = await insertListing(sql, listing)
    const tool = await insertListing(sql, { ...listing, itemType: "tool" })
    const stuck = await draftFor(
      { tier: "premium" },
      { generationStatus: "generating", content: BLOG_PLACEHOLDER_CONTENT }
    )
    await sql`UPDATE blogs SET updated_at = now() - interval '4 minutes'`

    const [{ count }] = await sql`SELECT count(*)::int AS count FROM payments`
    assert.equal(count, 0)
    const entries = await getStoriesToReview()
    assert.deepEqual(
      new Map(entries.map(({ itemId, reason }) => [itemId, reason])),
      new Map([[product, "not_started"], [tool, "not_started"], [stuck.itemId, "stuck"]])
    )
    assert.ok(entries.every(({ canWrite }) => canWrite))
    assert.equal((await getAdminPendingCounts()).stories, 3)
  })

  await t.test("a seeded tool's released story stays listed and can only be taken down", async () => {
    const scheduled = await seededTool("premium+", { status: "scheduled", content: LONG })
    const cutOff = await seededTool("premium", {
      status: "published",
      generationStatus: "generating",
    })
    const live = await seededTool("premium+", { status: "published" })

    const entries = await getStoriesToReview()
    assert.deepEqual(
      entries.map(({ itemId, reason, canMoveToReview, canWrite, canPublish }) => [
        itemId, reason, canMoveToReview, canWrite, canPublish,
      ]),
      [
        [scheduled, "unapproved", true, false, false],
        [cutOff, "stuck", true, false, false],
        [live, "short", true, false, false],
      ]
    )

    for (const { itemId, version } of entries) {
      const held = await moveStoryToReview(
        { itemType: "tool", itemId },
        { adminId: userId, version: version! }
      )
      assert.ok(held.success)
      const again = await publishStory(
        { itemType: "tool", itemId },
        { adminId: userId, version: held.blog.updatedAt.toISOString() }
      )
      assert.match(again.success ? "" : again.error, /LaunchNests added this listing/)
    }
    assert.deepEqual(await getStoriesToReview(), [])
  })

  await t.test("a story is not public without an approved, launched listing", async () => {
    const published = { status: "published", content: LONG }
    const live = await draftFor({}, published)
    const hidden = [
      await draftFor({ status: "rejected" }, published),
      await draftFor({ status: "pending" }, published),
      await draftFor({ isDeleted: true }, published),
      await draftFor({}, published),
    ]
    await sql`UPDATE products SET launch_year = ${new Date().getUTCFullYear() + 2}, launch_week = 1
      WHERE id = ${hidden[3].itemId}`

    const list = await listPublishedBlogs()
    assert.deepEqual([list.items.map(({ blog }) => blog.slug), list.totalCount], [[live.slug], 1])
    const similar = await getSimilarBlogs({ currentBlogId: randomUUID(), limit: 10 })
    assert.deepEqual(similar.map(({ blog }) => blog.slug), [live.slug])
    const productIds = [...hidden, live].map(({ itemId }) => itemId)
    assert.deepEqual(await getLiveBlogPathsForItems({ toolIds: [], productIds }), [`/blog/${live.slug}`])
  })

  await t.test("only admins can publish, hold or regenerate, and only from our own pages", async () => {
    const draft = await draftFor()
    const context = { params: Promise.resolve({}) }
    const routes = [
      await import("@/app/api/admin/blogs/publish/route"),
      await import("@/app/api/admin/blogs/regenerate/route"),
      await import("@/app/api/admin/blogs/review/route"),
    ]
    for (const { POST } of routes) {
      const post = (origin?: string) =>
        POST(
          new NextRequest("http://localhost/api/admin/blogs", {
            method: "POST",
            headers: origin ? { origin } : {},
            body: JSON.stringify({ itemType: "product", itemId: draft.itemId, version: draft.version }),
          }),
          context
        )
      assert.equal((await post()).status, 403)
      assert.equal((await post("https://evil.test")).status, 403)
      assert.equal((await post("http://localhost")).status, 404)
    }
    assert.equal((await statusOf(draft.itemId)).status, "draft")
  })

  await t.test("nothing in review is public", async () => {
    const hidden = [
      await draftFor(),
      await draftFor({ tier: "premium" }),
      await draftFor({}, { generationStatus: "failed" }),
      await draftFor({ launchDate: NEXT_WEEK }, { status: "scheduled", publishedAt: NEXT_WEEK }),
    ]
    const live = await draftFor({}, { status: "published", content: "public text" })

    const { GET } = await import("@/app/api/blogs/route")
    const response = await (await GET(new NextRequest("http://localhost/api/blogs"))).json()
    assert.deepEqual(
      response.data.map(({ blog }: { blog: { slug: string } }) => blog.slug),
      [live.slug]
    )
    assert.equal(response.totalCount, 1)

    for (const { itemId, slug } of hidden) {
      assert.equal(await getBlogBySlug(slug), null)
      assert.equal(await getBlogBySlug(slug, { allowScheduledPreview: true, viewerId: "stranger" }), null)
      assert.equal(await getLiveBlogForItem("product", itemId), null)
    }
    const productIds = [...hidden, live].map(({ itemId }) => itemId)
    assert.deepEqual(await getLiveBlogPathsForItems({ toolIds: [], productIds }), [
      `/blog/${live.slug}`,
    ])
    const similar = await getSimilarBlogs({ currentBlogId: randomUUID(), limit: 10 })
    assert.deepEqual(similar.map(({ blog }) => blog.slug), [live.slug])
  })
})
