import test, { after, beforeEach } from "node:test"
import assert from "node:assert/strict"
import { randomUUID } from "node:crypto"
import { NextRequest } from "next/server"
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

test("publishing and privacy of launch stories", { skip: SKIP_WITHOUT_DATABASE }, async (t) => {
  const database = await createStoryDatabase()
  const { sql } = database
  const { getStoriesToReview, publishStory } = await import("@/db/queries/admin/stories")
  const { getBlogBySlug, getLiveBlogForItem, getLiveBlogPathsForItems, getSimilarBlogs } =
    await import("@/db/queries/blogs")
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
  const publish = ({ itemId, version }: { itemId: string; version: string }) =>
    publishStory({ itemType: "product", itemId }, { adminId: userId, version })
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
      await draftFor({}, { generationStatus: "failed" }),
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

  await t.test("only admins can publish or regenerate, and only from our own pages", async () => {
    const draft = await draftFor()
    const context = { params: Promise.resolve({}) }
    const routes = [
      await import("@/app/api/admin/blogs/publish/route"),
      await import("@/app/api/admin/blogs/regenerate/route"),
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
