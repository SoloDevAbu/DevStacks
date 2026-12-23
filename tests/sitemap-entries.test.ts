import test from "node:test"
import assert from "node:assert/strict"
import sitemap from "@/app/sitemap"
import { installFakeDb } from "./helpers/fake-db"

const LAUNCHED = "docker"
const SCHEDULED = "redis"

const toolRow = (slug: string) => [slug, slug, null, "2026-12-01T00:00:00.000Z"]

// Every SQL query that hides unlaunched listings filters on the launch week.
const answer = ({ sql }: { sql: string }) => {
  if (sql.includes("count(distinct")) {
    return [
      [LAUNCHED, 5],
      [SCHEDULED, 5],
    ]
  }
  const isToolSlugQuery =
    /^select "slug", "name", "logo_url", "updated_at" from "tools"/.test(
      sql.replaceAll('"tools".', "")
    )
  if (!isToolSlugQuery) return []
  return sql.includes("launch_week")
    ? [toolRow(LAUNCHED)]
    : [toolRow(LAUNCHED), toolRow(SCHEDULED)]
}

test("sitemap lists built-with and alternatives pages of launched tools only", async () => {
  installFakeDb(answer)
  const paths = (await sitemap()).map(({ url }) => new URL(url).pathname)

  ;["tools", "built-with", "alternatives"].forEach((section) =>
    assert.ok(paths.includes(`/${section}/${LAUNCHED}`), section)
  )
  assert.ok(paths.includes(`/tools/${SCHEDULED}`))
  assert.ok(!paths.includes(`/built-with/${SCHEDULED}`))
  assert.ok(!paths.includes(`/alternatives/${SCHEDULED}`))
})
