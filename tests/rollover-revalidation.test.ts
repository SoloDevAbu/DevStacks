import { collectRevalidatedTags } from "./helpers/revalidation"
import test from "node:test"
import assert from "node:assert/strict"
import { NextRequest } from "next/server"
import { CACHE_TAGS } from "@/constants/cache"
import { ROUTES } from "@/constants/routes"
import { getCurrentWeek, shiftWeek } from "@/utils/iso-weeks"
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

test("the weekly rollover refreshes category, maker, alternatives and built-with pages", async () => {
  const tags = await runRollover()
  ;[
    "/tools/category/[slug]",
    "/products/category/[slug]",
    "/makers/[username]",
    "/alternatives/[slug]",
    "/built-with/[slug]",
  ].forEach((pattern) =>
    assert.ok(tags.includes(`_N_T_${pattern}/page`), pattern)
  )
})

test("the weekly rollover expires one tag per listing, after the shared pages", async () => {
  const tags = await runRollover()
  const prev = shiftWeek(getCurrentWeek().year, getCurrentWeek().week, -1)

  assert.deepEqual(tags.slice(-2).sort(), [
    `_N_T_/products/${PRODUCT_SLUG}`,
    `_N_T_/tools/${TOOL_SLUG}`,
  ])
  assert.equal(tags.filter((tag) => tag.includes(TOOL_SLUG)).length, 1)
  assert.equal(tags.filter((tag) => tag.includes(PRODUCT_SLUG)).length, 1)
  ;[
    CACHE_TAGS.WEEKLY_LAUNCHES,
    `_N_T_${ROUTES.UPCOMING}`,
    `_N_T_${ROUTES.LAUNCH_WEEK(prev.year, prev.week)}`,
  ].forEach((tag) => assert.ok(tags.slice(0, -2).includes(tag), tag))
})
