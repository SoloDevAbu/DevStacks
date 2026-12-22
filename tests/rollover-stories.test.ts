// Next reads AsyncLocalStorage from globalThis, which its server sets up first.
import "next/dist/server/node-environment-baseline"
import { workAsyncStorage } from "next/dist/server/app-render/work-async-storage.external"
import test, { after } from "node:test"
import assert from "node:assert/strict"
import { NextRequest } from "next/server"
import { ROUTES } from "@/constants/routes"
import { createStoryDatabase, SKIP_WITHOUT_DATABASE } from "./helpers/story-database"

type WorkStore = Parameters<typeof workAsyncStorage.run>[0]

test("the Monday rollover refreshes story pages with one call", { skip: SKIP_WITHOUT_DATABASE }, async () => {
  const database = await createStoryDatabase()
  after(database.drop)
  process.env.CRON_SECRET = "test-secret"
  const { POST } = await import("@/app/api/cron/rollover/route")

  const store = {
    route: "/test",
    // Weekly launches are read through unstable_cache, which this stand-in never fills.
    incrementalCache: {
      generateCacheKey: async (key: string) => key,
      get: async () => null,
      set: async () => {},
    },
    afterContext: { after: () => undefined },
  } as unknown as WorkStore

  const response = await workAsyncStorage.run(store, () =>
    POST(
      new NextRequest("http://localhost/api/cron/rollover", {
        method: "POST",
        headers: { authorization: "Bearer test-secret" },
      })
    )
  )
  assert.equal(response.status, 200)

  const tags = (store.pendingRevalidatedTags ?? []).map(({ tag }) => tag)
  assert.equal(tags.filter((tag) => tag === `_N_T_${ROUTES.BLOG_POST_PATTERN}/page`).length, 1)
})
