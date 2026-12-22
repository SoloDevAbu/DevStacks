import test from "node:test"
import assert from "node:assert/strict"
import { setTimeout as delay } from "node:timers/promises"
import { runCronRoutes } from "@/lib/cron/run-routes"

const ROUTES = ["/badge", "/directory"]

test("a run where every route succeeds does not fail", async () => {
  const called: string[] = []
  await runCronRoutes(ROUTES, async (route) => {
    called.push(route)
    return true
  })
  assert.deepEqual(called, ROUTES)
})

for (const [name, fail] of [
  ["answers with an error", async () => false],
  [
    "cannot be reached",
    async () => {
      throw new Error("connection lost")
    },
  ],
] as const) {
  for (const failing of ROUTES) {
    test(`the run fails only after the other route finished when ${failing} ${name}`, async (t) => {
      t.mock.method(console, "error", () => undefined)
      const finished: string[] = []
      const run = runCronRoutes(ROUTES, async (route) => {
        if (route === failing) return fail()
        await delay(20)
        finished.push(route)
        return true
      })
      await assert.rejects(run, { message: `[Cron] Failed: ${failing}` })
      assert.deepEqual(
        finished,
        ROUTES.filter((route) => route !== failing)
      )
    })
  }
}

test("both failures are named", async () => {
  await assert.rejects(
    runCronRoutes(ROUTES, async () => false),
    { message: "[Cron] Failed: /badge, /directory" }
  )
})
