// Next.js keeps request state in async storage that has to exist before anything else loads.
import "next/dist/server/node-environment-baseline"
import assert from "node:assert/strict"
import { after, before, beforeEach, describe, mock, test } from "node:test"
import type { ReactElement } from "react"
import { NextRequest } from "next/server"
import { workAsyncStorage } from "next/dist/server/app-render/work-async-storage.external"
import { workUnitAsyncStorage } from "next/dist/server/app-render/work-unit-async-storage.external"
import type { WorkUnitStore } from "next/dist/server/app-render/work-unit-async-storage.external"
import type { WorkStore } from "next/dist/server/app-render/work-async-storage.external"
import {
  SKIP_WITHOUT_DATABASE,
  createTestDatabase,
  insertListing,
  insertUser,
} from "./helpers/test-database"
import type { LaunchItemType } from "@/constants/launches"
import {
  getChangedMedia,
  toListingMedia,
  type ListingMedia,
} from "@/utils/dashboard/listing-edit"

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
    let editPages: Record<
      LaunchItemType,
      (props: { params: Promise<{ slug: string }> }) => Promise<ReactElement>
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
      editPages = {
        product: (await import("@/app/dashboard/products/[slug]/edit/page"))
          .default,
        tool: (await import("@/app/dashboard/tools/[slug]/edit/page")).default,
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

    const FAQS = [
      { question: "Is it open source?", answer: "Yes." },
      { question: "Is there an API?", answer: "Yes, REST." },
    ]
    // What the edit form is given when the maker opens the page.
    const openEditPage = async (itemType: LaunchItemType, id: string) => {
      const element = await workAsyncStorage.run(REQUEST_STORE, () =>
        workUnitAsyncStorage.run(
          {
            type: "request",
            phase: "render",
            headers: new Headers(),
          } as unknown as WorkUnitStore,
          () =>
            editPages[itemType]({
              params: Promise.resolve({ slug: `item-${id}` }),
            })
        )
      )
      return toListingMedia(
        (element.props as Record<string, Partial<ListingMedia>>)[itemType]
      )
    }
    const readFaqs = (itemType: LaunchItemType, id: string) => {
      const { sql } = database
      return sql`
      SELECT question, answer FROM ${sql(`${itemType}_faqs`)}
      WHERE ${sql(`${itemType}_id`)} = ${id} ORDER BY sort_order`.then((rows) =>
        rows.map((row) => ({ ...row }))
      )
    }
    const approvePending = async () => {
      const [revision] =
        await database.sql`SELECT id, payload FROM listing_revisions WHERE status = 'pending'`
      await revisions.approveRevision(
        revision.id,
        await insertUser(database.sql)
      )
      return revision.payload
    }

    for (const itemType of ["product", "tool"] as const) {
      for (const status of ["pending", "approved"] as const) {
        test(`a ${status} ${itemType} keeps its FAQs when the edit form saves another field`, async () => {
          const id = await addListing(itemType, "pending")
          await patch(itemType, id, { faqs: FAQS })
          const { sql } = database
          await sql`UPDATE ${sql(`${itemType}s`)} SET status = ${status} WHERE id = ${id}`

          const opened = await openEditPage(itemType, id)
          assert.deepEqual(opened.faqs, FAQS)

          const typo = {
            tagline: "Fixed typo",
            ...getChangedMedia(opened, opened),
          }
          assert.deepEqual(Object.keys(typo), ["tagline"])
          await patch(itemType, id, typo)
          if (status === "approved") await approvePending()
          assert.deepEqual(await readFaqs(itemType, id), FAQS)

          const kept = opened.faqs.slice(1)
          await patch(
            itemType,
            id,
            getChangedMedia({ ...opened, faqs: kept }, opened)
          )
          if (status === "approved") await approvePending()
          assert.deepEqual(await readFaqs(itemType, id), kept)
        })
      }

      test(`a ${itemType}'s edit in review wins over its saved FAQs in the form`, async () => {
        const id = await addListing(itemType, "pending")
        await patch(itemType, id, { faqs: FAQS })
        const { sql } = database
        await sql`UPDATE ${sql(`${itemType}s`)} SET status = 'approved' WHERE id = ${id}`
        await patch(itemType, id, { faqs: FAQS.slice(1) })
        assert.deepEqual((await openEditPage(itemType, id)).faqs, FAQS.slice(1))
      })

      test(`an emptied link is cleared on a ${itemType}`, async () => {
        const id = await addListing(itemType, "pending")
        const { sql } = database
        const readLink = async () => {
          const [row] =
            await sql`SELECT discord_url FROM ${sql(`${itemType}s`)} WHERE id = ${id}`
          return row.discord_url
        }
        await patch(itemType, id, { discordUrl: "https://discord.gg/test" })
        assert.equal(await readLink(), "https://discord.gg/test")
        await patch(itemType, id, { discordUrl: "" })
        assert.equal(await readLink(), null)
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
