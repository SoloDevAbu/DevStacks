// Next.js keeps request state in async storage that has to exist before anything else loads.
import "next/dist/server/node-environment-baseline"
import assert from "node:assert/strict"
import { after, before, beforeEach, describe, mock, test } from "node:test"
import { NextRequest } from "next/server"
import {
  SKIP_WITHOUT_DATABASE,
  createTestDatabase,
  insertListing,
  insertUser,
} from "./helpers/test-database"
import { collectRevalidatedTags } from "./helpers/revalidation"
import type { LaunchItemType } from "@/constants/launches"

const ADMIN_EMAIL = "owner@example.test"
const ORIGIN = "http://localhost:3000"
const REASON = "The website does not load."

type Database = Awaited<ReturnType<typeof createTestDatabase>>

const withFailingAuditInsert = async (
  sql: Database["sql"],
  work: () => Promise<void>
) => {
  await sql.unsafe(`
    CREATE FUNCTION fail_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'forced'; END $$;
    CREATE TRIGGER fail_audit BEFORE INSERT ON admin_audit_log FOR EACH ROW EXECUTE FUNCTION fail_audit();`)
  try {
    await work()
  } finally {
    await sql.unsafe(
      "DROP TRIGGER fail_audit ON admin_audit_log; DROP FUNCTION fail_audit();"
    )
  }
}

describe(
  "reviewing a submission through its route",
  { skip: SKIP_WITHOUT_DATABASE },
  () => {
    let database: Database
    let route: typeof import("@/app/api/admin/submissions/[type]/[id]/route")
    let adminId: string
    let makerId: string

    before(async () => {
      database = await createTestDatabase()
      Object.assign(process.env, {
        ADMIN_EMAILS: ADMIN_EMAIL,
        BETTER_AUTH_SECRET: "test-only-secret-that-is-long-enough-000",
        BETTER_AUTH_URL: ORIGIN,
      })
      const { auth } = await import("@/lib/auth")
      mock.method(auth.api, "getSession", async () => ({
        user: {
          id: adminId,
          email: ADMIN_EMAIL,
          name: "Owner",
          emailVerified: true,
        },
      }))
      mock.method(globalThis, "fetch", async () => {
        throw new Error("No request may leave this test")
      })
      route = await import("@/app/api/admin/submissions/[type]/[id]/route")
    })
    after(async () => {
      mock.restoreAll()
      await database?.drop()
    })
    beforeEach(async () => {
      await database.sql`DELETE FROM admin_audit_log`
      await database.reset()
      adminId = await insertUser(database.sql)
      makerId = await insertUser(database.sql)
    })

    const review = async (
      itemType: LaunchItemType,
      id: string,
      body: { status: string; reviewNote?: string }
    ) => {
      let httpStatus = 0
      const tags = await collectRevalidatedTags(async () => {
        const response = await route.PATCH(
          new NextRequest(`${ORIGIN}/api/admin/submissions/${itemType}/${id}`, {
            method: "PATCH",
            headers: { origin: ORIGIN },
            body: JSON.stringify(body),
          }),
          { params: Promise.resolve({ type: itemType, id }) }
        )
        httpStatus = response.status
      })
      return { httpStatus, tags }
    }

    const readState = async (itemType: LaunchItemType, id: string) => {
      const { sql } = database
      const owner = sql(`${itemType}_id`)
      const [row] = await sql`
        SELECT i.status, i.review_note, i.reviewed_by, l.status AS launch_status
        FROM ${sql(`${itemType}s`)} i JOIN launches l ON l.${owner} = i.id
        WHERE i.id = ${id}`
      return { ...row }
    }

    const readLog = async () => {
      const rows = await database.sql`
        SELECT admin_id, action, target_type, target_id, metadata
        FROM admin_audit_log`
      return rows.map((row) => ({ ...row }))
    }

    const addPending = (itemType: LaunchItemType) =>
      insertListing(database.sql, {
        userId: makerId,
        itemType,
        year: 2027,
        week: 3,
      })

    for (const itemType of ["product", "tool"] as const) {
      const reviews = [
        { from: "pending", status: "approved", action: "submission.approved" },
        {
          from: "pending",
          status: "rejected",
          action: "submission.rejected",
          reviewNote: REASON,
        },
        { from: "approved", status: "pending", action: "submission.reset" },
      ] as const

      for (const { from, status, action, ...rest } of reviews) {
        const reviewNote = "reviewNote" in rest ? rest.reviewNote : undefined

        test(`a ${itemType} set to ${status} saves the status and one audit entry`, async () => {
          const id = await insertListing(database.sql, {
            userId: makerId,
            itemType,
            year: 2027,
            week: 3,
            status: from,
          })

          const result = await review(itemType, id, { status, reviewNote })

          assert.equal(result.httpStatus, 200)
          assert.ok(result.tags.length > 0)
          assert.deepEqual(await readState(itemType, id), {
            status,
            review_note: reviewNote ?? null,
            reviewed_by: status === "pending" ? null : adminId,
            launch_status: status,
          })
          assert.deepEqual(await readLog(), [
            {
              admin_id: adminId,
              action,
              target_type: itemType,
              target_id: id,
              metadata: {
                name: "Item",
                slug: `item-${id}`,
                reviewNote: reviewNote ?? null,
              },
            },
          ])
        })
      }

      test(`a failed audit entry leaves the ${itemType} as it was`, async () => {
        const id = await addPending(itemType)
        const stateBefore = await readState(itemType, id)
        mock.method(console, "error", () => {})

        await withFailingAuditInsert(database.sql, async () => {
          const result = await review(itemType, id, { status: "approved" })
          assert.equal(result.httpStatus, 500)
          assert.deepEqual(result.tags, [])
        })

        assert.deepEqual(await readState(itemType, id), stateBefore)
        assert.deepEqual(await readLog(), [])

        assert.equal(
          (await review(itemType, id, { status: "approved" })).httpStatus,
          200
        )
        assert.equal((await readLog()).length, 1)
      })
    }
  }
)
