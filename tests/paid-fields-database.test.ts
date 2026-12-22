import assert from "node:assert/strict"
import { after, before, beforeEach, describe, test } from "node:test"
import {
  SKIP_WITHOUT_DATABASE,
  createTestDatabase,
  insertListing,
  insertPayment,
  insertUser,
  readListing,
} from "./helpers/test-database"
import type { ListingUpdateResult } from "@/lib/api/listing-update"
import { getPaymentWeek } from "@/utils/launches/week-choice"
import {
  PlanNotActiveError,
  savePremiumFields,
} from "@/utils/submit/premium-fields"
import type { PendingLaunch } from "@/utils/submit/pending-launch"

const NOW = new Date("2026-12-22T10:00:00Z")
const PREMIUM_FIELDS = {
  metaTitle: "A better title",
  keywords: "queues, jobs",
  images: ["https://a.test/1.png", "https://a.test/2.png"],
  faqs: [{ question: "Is it open source?", answer: "Yes, under MIT." }],
}

describe("paid fields and weeks", { skip: SKIP_WITHOUT_DATABASE }, () => {
  let database: Awaited<ReturnType<typeof createTestDatabase>>
  let settle: typeof import("@/db/queries/payments/settle-listing")
  let edits: typeof import("@/lib/listings/submit-edit")
  let userId: string

  before(async () => {
    database = await createTestDatabase()
    settle = await import("@/db/queries/payments/settle-listing")
    edits = await import("@/lib/listings/submit-edit")
  })
  after(() => database?.drop())
  beforeEach(async () => {
    await database.reset()
    userId = await insertUser(database.sql)
  })

  const saveFields = (id: string) =>
    savePremiumFields(
      {
        id,
        slug: `item-${id}`,
        premiumFields: PREMIUM_FIELDS,
      } as unknown as PendingLaunch,
      {
        getListing: async () => {
          const [row] =
            await database.sql`SELECT tier FROM products WHERE id = ${id}`
          return { tier: row.tier as string }
        },
        updateListing: async ({ slug, premiumFields }) => {
          const { item, queued } = await edits.submitProductEdit(
            slug,
            userId,
            premiumFields
          )
          return { item, revisionPending: queued } as ListingUpdateResult<{
            tier: string
          }>
        },
      }
    )

  const readFields = async (id: string) => {
    const [row] = await database.sql`
      SELECT meta_title, keywords, images,
        (SELECT count(*)::int FROM product_faqs WHERE product_id = ${id}) AS faqs
      FROM products WHERE id = ${id}`
    return row
  }

  test("fields wait for the webhook, then all of them are stored", async () => {
    const itemId = await insertListing(database.sql, {
      userId,
      year: 2027,
      week: 3,
    })
    const paymentId = await insertPayment(database.sql, { userId, itemId })

    await assert.rejects(saveFields(itemId), PlanNotActiveError)
    assert.equal((await readFields(itemId)).meta_title, null)

    await settle.settleListingPayment({ paymentId, now: NOW })
    await saveFields(itemId)

    const saved = await readFields(itemId)
    assert.equal(saved.meta_title, PREMIUM_FIELDS.metaTitle)
    assert.equal(saved.keywords, PREMIUM_FIELDS.keywords)
    assert.deepEqual(saved.images, PREMIUM_FIELDS.images)
    assert.equal(saved.faqs, 1)
  })

  for (const { name, wanted, saved } of [
    {
      name: "a full week",
      wanted: { year: 2027, week: 1 },
      saved: { year: 2027, week: 5 },
    },
    {
      name: "a week that started",
      wanted: { year: 2026, week: 52 },
      saved: { year: 2027, week: 5 },
    },
    {
      name: "a saved week that started",
      wanted: null,
      saved: { year: 2026, week: 51 },
    },
    { name: "the saved week", wanted: null, saved: { year: 2027, week: 3 } },
  ]) {
    test(`the week shown before paying is the week the webhook gives: ${name}`, async () => {
      const itemId = await insertListing(database.sql, { userId, ...saved })
      const shown = getPaymentWeek({
        wanted,
        listing: {
          status: "pending",
          launchYear: saved.year,
          launchWeek: saved.week,
        },
        now: NOW,
      })
      const paymentId = await insertPayment(database.sql, {
        userId,
        itemId,
        requestedWeek: shown.week ?? undefined,
      })
      await settle.settleListingPayment({ paymentId, now: NOW })

      const listing = await readListing(database.sql, itemId)
      assert.deepEqual({ year: listing.year, week: listing.week }, shown.week)
    })
  }
})
