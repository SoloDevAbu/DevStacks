// Next.js keeps request state in async storage that has to exist before anything else loads.
import "next/dist/server/node-environment-baseline"
import assert from "node:assert/strict"
import { after, before, beforeEach, describe, mock, test } from "node:test"
import { NextRequest } from "next/server"
import { workAsyncStorage } from "next/dist/server/app-render/work-async-storage.external"
import type { WorkStore } from "next/dist/server/app-render/work-async-storage.external"
import {
  SKIP_WITHOUT_DATABASE,
  createTestDatabase,
  insertListing,
  insertUser,
} from "./helpers/test-database"
import type { LaunchItemType } from "@/constants/launches"

const WEEK = { year: 2027, week: 3 }
const DETAILS = {
  tags: ["queues", "jobs"],
  platforms: ["Web", "iOS"],
  pricing: "Paid",
  images: ["https://a.test/1.png"],
}

// The part of a request that `after` and the cache helpers need, which Next.js sets up when serving.
const REQUEST_STORE = {
  route: "/api",
  incrementalCache: {},
  afterContext: { after: () => {} },
} as unknown as WorkStore

describe(
  "editing a listing through its route",
  { skip: SKIP_WITHOUT_DATABASE },
  () => {
    let database: Awaited<ReturnType<typeof createTestDatabase>>
    let patchRoutes: Record<
      LaunchItemType,
      (
        req: NextRequest,
        context: { params: Promise<{ slug: string }> }
      ) => Promise<Response>
    >
    let fields: typeof import("@/app/api/users/submissions/[type]/[slug]/route")
    let revisions: typeof import("@/db/queries/admin/revisions")
    let userId: string
    let signedInAs: string

    before(async () => {
      database = await createTestDatabase()
      Object.assign(process.env, {
        BETTER_AUTH_SECRET: "test-only-secret-that-is-long-enough-000",
        BETTER_AUTH_URL: "http://localhost:3000",
      })
      const { auth } = await import("@/lib/auth")
      mock.method(auth.api, "getSession", async () => ({
        user: { id: signedInAs, email: "maker@example.test", name: "Maker" },
      }))
      patchRoutes = {
        product: (await import("@/app/api/products/[slug]/route")).PATCH,
        tool: (await import("@/app/api/tools/[slug]/route")).PATCH,
      }
      fields = await import("@/app/api/users/submissions/[type]/[slug]/route")
      revisions = await import("@/db/queries/admin/revisions")
    })
    after(() => database?.drop())
    beforeEach(async () => {
      await database.reset()
      userId = await insertUser(database.sql)
      signedInAs = userId
    })

    const addListing = async (
      itemType: LaunchItemType,
      status: "pending" | "approved"
    ) => {
      const { sql } = database
      const id = await insertListing(sql, {
        userId,
        itemType,
        ...WEEK,
        tier: "premium",
        status,
      })
      await sql`
      UPDATE ${sql(`${itemType}s`)}
      SET tags = ${DETAILS.tags}, platforms = ${DETAILS.platforms}, pricing = ${DETAILS.pricing}, images = ${DETAILS.images}
      WHERE id = ${id}`
      return id
    }
    const readDetails = async (itemType: LaunchItemType, id: string) => {
      const { sql } = database
      const [row] = await sql`
      SELECT tags, platforms, pricing, images, meta_title FROM ${sql(`${itemType}s`)} WHERE id = ${id}`
      return { ...row }
    }
    const patch = (itemType: LaunchItemType, id: string, body: object) =>
      workAsyncStorage.run(REQUEST_STORE, () =>
        patchRoutes[itemType](
          new NextRequest(`http://localhost:3000/api/${itemType}s/item-${id}`, {
            method: "PATCH",
            body: JSON.stringify(body),
          }),
          { params: Promise.resolve({ slug: `item-${id}` }) }
        )
      )
    const readFields = async (itemType: string, id: string) => {
      const response = await fields.GET(
        new NextRequest("http://localhost:3000/api/users/submissions"),
        { params: Promise.resolve({ type: itemType, slug: `item-${id}` }) }
      )
      return { status: response.status, data: (await response.json()).data }
    }

    for (const itemType of ["product", "tool"] as const) {
      test(`a ${itemType} keeps the fields an edit didn't send`, async () => {
        const id = await addListing(itemType, "pending")
        const response = await patch(itemType, id, { metaTitle: "A title" })
        assert.equal(response.status, 200, await response.clone().text())
        assert.deepEqual(await readDetails(itemType, id), {
          ...DETAILS,
          meta_title: "A title",
        })
      })

      test(`a live ${itemType} keeps them too once the edit is approved`, async () => {
        const id = await addListing(itemType, "approved")
        const response = await patch(itemType, id, { metaTitle: "A title" })
        assert.equal(response.status, 202, await response.clone().text())

        const [revision] =
          await database.sql`SELECT id, payload FROM listing_revisions`
        assert.deepEqual(revision.payload, { metaTitle: "A title" })
        const reviewerId = await insertUser(database.sql)
        await revisions.approveRevision(revision.id, reviewerId)
        assert.deepEqual(await readDetails(itemType, id), {
          ...DETAILS,
          meta_title: "A title",
        })
      })

      test(`a ${itemType}'s paid fields include an edit still in review`, async () => {
        const id = await addListing(itemType, "approved")
        const faqs = [{ question: "Is it open source?", answer: "Yes." }]
        const images = ["https://a.test/new.png"]
        await patch(itemType, id, { images, faqs })

        const { data } = await readFields(itemType, id)
        assert.equal(data.tier, "premium")
        assert.deepEqual(data.images, images)
        assert.deepEqual(data.faqs, faqs)
      })
    }

    test("saved FAQs are listed, and only for the listing's owner", async () => {
      const id = await addListing("product", "pending")
      const other = await addListing("product", "pending")
      const faqs = [{ question: "Is it open source?", answer: "Yes." }]
      await patch("product", id, { faqs })
      assert.deepEqual((await readFields("product", id)).data.faqs, faqs)
      assert.deepEqual((await readFields("product", other)).data.faqs, [])

      signedInAs = await insertUser(database.sql)
      assert.equal((await readFields("product", id)).status, 404)
      assert.equal((await readFields("blog", id)).status, 400)
    })
  }
)
