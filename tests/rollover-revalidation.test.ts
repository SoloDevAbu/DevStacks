import { collectRevalidatedTags } from "./helpers/revalidation"
import test from "node:test"
import assert from "node:assert/strict"
import { NextRequest } from "next/server"
import { installFakeDb } from "./helpers/fake-db"

process.env.CRON_SECRET = "test-secret"
process.env.INDEXNOW_KEY = ""

test("the weekly rollover refreshes every category and maker page", async () => {
  const { POST } = await import("@/app/api/cron/rollover/route")
  installFakeDb()

  let status = 0
  const tags = await collectRevalidatedTags(async () => {
    const response = await POST(
      new NextRequest("http://localhost/api/cron/rollover", {
        method: "POST",
        headers: { authorization: "Bearer test-secret" },
      })
    )
    status = response.status
  })

  assert.equal(status, 200)
  ;[
    "/tools/category/[slug]",
    "/products/category/[slug]",
    "/makers/[username]",
  ].forEach((pattern) =>
    assert.ok(tags.includes(`_N_T_${pattern}/page`), pattern)
  )
})
