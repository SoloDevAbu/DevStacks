import { collectRevalidatedTags } from "./helpers/revalidation"
import test from "node:test"
import assert from "node:assert/strict"
import { NextRequest } from "next/server"
import { installFakeDb } from "./helpers/fake-db"

process.env.CRON_SECRET = "test-secret"
process.env.INDEXNOW_KEY = ""

const TOOL_SLUG = "docker"
const PRODUCT_SLUG = "acme"

// Listing columns start with id, slug and name; the rest stay empty.
const listingRow = (slug: string) => [slug, slug, slug, ...Array(16).fill(null)]

const runRollover = async () => {
  const { POST } = await import("@/app/api/cron/rollover/route")
  installFakeDb(({ sql }) => {
    if (/^select .* from "tools" left join "categories"/.test(sql)) {
      return [listingRow(TOOL_SLUG)]
    }
    if (/^select .* from "products" left join "categories"/.test(sql)) {
      return [listingRow(PRODUCT_SLUG)]
    }
    return []
  })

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
  return tags
}

test("the weekly rollover refreshes every category and maker page", async () => {
  const tags = await runRollover()
  ;[
    "/tools/category/[slug]",
    "/products/category/[slug]",
    "/makers/[username]",
  ].forEach((pattern) =>
    assert.ok(tags.includes(`_N_T_${pattern}/page`), pattern)
  )
})

test("the weekly rollover refreshes pages that answered 404 before launch", async () => {
  const tags = await runRollover()

  ;["tools", "alternatives", "built-with"].forEach((section) => {
    assert.ok(tags.includes(`_N_T_/${section}/${TOOL_SLUG}`), section)
    assert.ok(tags.includes(`_N_T_/api/md/${section}/${TOOL_SLUG}`), section)
  })
  assert.ok(tags.includes(`_N_T_/products/${PRODUCT_SLUG}`))
  assert.ok(!tags.includes(`_N_T_/alternatives/${PRODUCT_SLUG}`))
})
