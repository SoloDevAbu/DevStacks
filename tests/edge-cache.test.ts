import test, { type TestContext } from "node:test"
import assert from "node:assert/strict"
import {
  EDGE_API_CACHE,
  EDGE_CACHE_KEY,
  EDGE_HTML_CACHE,
  EDGE_REFRESH_LOCK_MS,
} from "@/constants/edge-cache"
import { toEdgeCacheKey, withEdgeCache } from "@/lib/cache/edge-cache"

const ORIGIN = "https://www.launchnests.com"
const PUBLIC_CACHE_CONTROL = "s-maxage=900, stale-while-revalidate=2592000"
const STALE_AFTER_MS = EDGE_HTML_CACHE.FRESH_SECONDS * 1000 + 1
const START = Date.UTC(2026, 11, 23)

type Render = (request: Request) => Response | Promise<Response>

const page = (body: string, headers: Record<string, string> = {}) =>
  new Response(body, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": PUBLIC_CACHE_CONTROL,
      ...headers,
    },
  })

const json = (body: unknown) =>
  Response.json(body, { headers: { "cache-control": PUBLIC_CACHE_CONTROL } })

const setBuild = (buildId?: string) => {
  if (buildId === undefined) delete process.env.OPEN_NEXT_BUILD_ID
  else process.env.OPEN_NEXT_BUILD_ID = buildId
}

const setUp = (t: TestContext, render: Render) => {
  const stored = new Map<string, Response>()
  const cache = {
    match: async (key: Request) => stored.get(key.url)?.clone(),
    put: async (key: Request, response: Response) => {
      stored.set(key.url, response)
    },
    delete: async (key: Request) => stored.delete(key.url),
  }
  const scope = globalThis as unknown as { caches?: unknown }
  const originalCaches = Object.getOwnPropertyDescriptor(scope, "caches")
  const originalBuildId = process.env.OPEN_NEXT_BUILD_ID
  Object.defineProperty(scope, "caches", {
    configurable: true,
    value: { default: cache },
  })
  t.after(() => {
    if (originalCaches) Object.defineProperty(scope, "caches", originalCaches)
    else delete scope.caches
    setBuild(originalBuildId)
  })
  setBuild("build-a")
  t.mock.timers.enable({ apis: ["Date"], now: START })

  const rendered: string[] = []
  const state = { render }
  const background: Promise<unknown>[] = []
  const handler = withEdgeCache<undefined>(async (request) => {
    rendered.push(request.url)
    return state.render(request)
  })

  // Resolves with the visitor's answer. settle() then waits for the background work.
  const visit = async (path: string, init?: RequestInit) => {
    const response = await handler(
      new Request(`${ORIGIN}${path}`, init),
      undefined,
      { waitUntil: (promise) => void background.push(promise) }
    )
    return {
      status: response.status,
      cacheStatus: response.headers.get(EDGE_HTML_CACHE.STATUS_HEADER),
      headers: response.headers,
      body: await response.text(),
    }
  }
  const settle = async () => {
    while (background.length > 0) await Promise.all(background.splice(0))
  }

  return { stored, rendered, state, visit, settle }
}

test("a page is stored on the first visit and served from the cache after that", async (t) => {
  const { rendered, visit, settle } = setUp(t, () => page("about"))

  const first = await visit("/about")
  await settle()
  const second = await visit("/about")

  assert.equal(first.cacheStatus, "MISS")
  assert.equal(second.cacheStatus, "HIT")
  assert.equal(second.body, "about")
  assert.equal(second.headers.get("cache-control"), PUBLIC_CACHE_CONTROL)
  assert.equal(rendered.length, 1)
})

for (const [path, answer] of [
  ["/about", (build: string) => page(build)],
  [EDGE_API_CACHE.PATHS[0], (build: string) => json({ build })],
] as const) {
  test(`a new build never uses the previous build's copy of ${path}`, async (t) => {
    const { visit, settle } = setUp(t, () =>
      answer(process.env.OPEN_NEXT_BUILD_ID ?? "")
    )
    await visit(path)
    await settle()

    setBuild("build-b")
    const afterDeploy = await visit(path)
    await settle()
    assert.equal(afterDeploy.cacheStatus, "MISS")
    assert.match(afterDeploy.body, /build-b/)

    setBuild("build-a")
    const afterRollback = await visit(path)
    assert.equal(afterRollback.cacheStatus, "HIT")
    assert.match(afterRollback.body, /build-a/)
  })
}

test("a missing build id keeps the cache on and is logged once", async (t) => {
  const { visit, settle } = setUp(t, () => page("about"))
  const logged = t.mock.method(console, "error", () => undefined)
  setBuild(undefined)

  await visit("/about")
  await settle()
  const second = await visit("/about")

  assert.equal(second.cacheStatus, "HIT")
  assert.equal(logged.mock.callCount(), 1)
  assert.match(String(logged.mock.calls[0].arguments[0]), /OPEN_NEXT_BUILD_ID/)
})

test("a refresh renders the clean URL and replaces the stored copy", async (t) => {
  const { rendered, state, visit, settle } = setUp(t, () => page("old"))
  await visit("/about?utm_source=x")
  await settle()

  state.render = () => page("new")
  t.mock.timers.setTime(START + STALE_AFTER_MS)
  const stale = await visit("/about")
  await settle()

  assert.equal(stale.cacheStatus, "STALE")
  assert.equal(stale.body, "old")
  assert.equal(rendered.at(-1), `${ORIGIN}/about`)
  const refreshed = await visit("/about")
  assert.equal(refreshed.cacheStatus, "HIT")
  assert.equal(refreshed.body, "new")
})

test("a refresh of an API answer keeps its query and drops the build id", async (t) => {
  const path = `${EDGE_API_CACHE.PATHS[1]}?week=50&year=2026`
  const { rendered, visit, settle } = setUp(t, () => json([]))
  await visit(path)
  await settle()

  t.mock.timers.setTime(START + EDGE_API_CACHE.FRESH_SECONDS * 1000 + 1)
  assert.equal((await visit(path)).cacheStatus, "STALE")
  await settle()

  assert.deepEqual(rendered.slice(1), [`${ORIGIN}${path}`])
})

for (const status of [500, 503, 429]) {
  test(`a refresh that answers ${status} keeps the old copy`, async (t) => {
    const { state, stored, visit, settle } = setUp(t, () => page("old"))
    await visit("/about")
    await settle()

    state.render = () => new Response("error", { status })
    t.mock.timers.setTime(START + STALE_AFTER_MS)
    await visit("/about")
    await settle()

    assert.equal(stored.size, 1)
    const next = await visit("/about")
    assert.equal(next.cacheStatus, "STALE")
    assert.equal(next.body, "old")
  })
}

for (const [name, answer] of [
  ["404", () => new Response("gone", { status: 404 })],
  ["410", () => new Response("gone", { status: 410 })],
  [
    "a redirect",
    () => new Response(null, { status: 308, headers: { location: "/" } }),
  ],
  ["a private page", () => page("mine", { "cache-control": "private" })],
  ["a page that sets a cookie", () => page("mine", { "set-cookie": "a=b" })],
] as const) {
  test(`a refresh that answers ${name} removes the old copy`, async (t) => {
    const { state, stored, visit, settle } = setUp(t, () => page("old"))
    await visit("/about")
    await settle()

    state.render = answer
    t.mock.timers.setTime(START + STALE_AFTER_MS)
    await visit("/about")
    await settle()

    assert.equal(stored.size, 0)
  })
}

test("a refresh that never finishes blocks the next one for 30 seconds only", async (t) => {
  const { rendered, state, visit, settle } = setUp(t, () => page("old"))
  await visit("/stuck")
  await settle()

  state.render = () => new Promise<Response>(() => undefined)
  const stuckAt = START + STALE_AFTER_MS
  t.mock.timers.setTime(stuckAt)
  await visit("/stuck")
  assert.equal(rendered.length, 2)

  t.mock.timers.setTime(stuckAt + EDGE_REFRESH_LOCK_MS - 1)
  await visit("/stuck")
  assert.equal(rendered.length, 2)

  t.mock.timers.setTime(stuckAt + EDGE_REFRESH_LOCK_MS)
  await visit("/stuck")
  assert.equal(rendered.length, 3)
})

test("a late refresh does not release the lock of a newer one", async (t) => {
  const { rendered, state, visit, settle } = setUp(t, () => page("old"))
  await visit("/late")
  await settle()

  const pending: ((response: Response) => void)[] = []
  state.render = () => new Promise((resolve) => pending.push(resolve))
  const firstAt = START + STALE_AFTER_MS
  t.mock.timers.setTime(firstAt)
  await visit("/late")
  t.mock.timers.setTime(firstAt + EDGE_REFRESH_LOCK_MS)
  await visit("/late")
  assert.equal(rendered.length, 3)

  pending[0](new Response("error", { status: 500 }))
  await new Promise((resolve) => setImmediate(resolve))
  await visit("/late")
  assert.equal(rendered.length, 3)
})

test("campaign parameters share one copy, other parameters skip the cache", async (t) => {
  const { stored, visit, settle } = setUp(t, () => page("about"))
  await visit("/about?utm_source=x&utm_medium=y&gclid=1")
  await settle()

  assert.equal((await visit("/about?utm_campaign=z")).cacheStatus, "HIT")
  assert.equal((await visit("/about")).cacheStatus, "HIT")
  assert.equal((await visit("/about?q=1")).cacheStatus, null)
  assert.equal(stored.size, 1)
})

for (const path of ["/about", ...EDGE_API_CACHE.PATHS]) {
  test(`a visitor cannot reach the stored copy of ${path} through the reserved parameter`, async (t) => {
    const { stored, visit, settle } = setUp(t, () =>
      path === "/about" ? page("about") : json([])
    )
    const poisoned = await visit(
      `${path}?${EDGE_CACHE_KEY.BUILD_PARAM}=build-a`
    )
    await settle()

    assert.equal(poisoned.cacheStatus, null)
    assert.equal(stored.size, 0)
  })
}

test("last week's winners are cached like the other public answers", async (t) => {
  const { visit, settle } = setUp(t, () => json({ winners: [] }))
  assert.equal((await visit("/api/launches/winners")).cacheStatus, "MISS")
  await settle()
  assert.equal((await visit("/api/launches/winners")).cacheStatus, "HIT")
})

for (const method of ["GET", "HEAD"]) {
  test(`${method} for a missing static file is answered without OpenNext`, async (t) => {
    const { rendered, stored, visit } = setUp(t, () => page("app"))
    const missing = await visit("/_next/static/chunks/gone.js", { method })

    assert.equal(missing.status, 404)
    assert.match(missing.headers.get("content-type") ?? "", /^text\/plain/)
    assert.equal(missing.headers.get("cache-control"), "no-store")
    assert.equal(rendered.length, 0)
    assert.equal(stored.size, 0)
  })
}

for (const path of [
  "/pricing",
  "/submit",
  "/dashboard",
  "/admin/stories",
  "/api/auth/get-session",
]) {
  test(`${path} is never stored`, async (t) => {
    const { rendered, stored, visit, settle } = setUp(t, () => page("page"))
    await visit(path)
    await settle()
    const second = await visit(path)

    assert.equal(second.cacheStatus, null)
    assert.equal(rendered.length, 2)
    assert.equal(stored.size, 0)
  })
}

test("requests with navigation or authorization headers are never stored", async (t) => {
  const { stored, visit, settle } = setUp(t, () => page("page"))
  await visit("/about", { headers: { rsc: "1" } })
  await visit("/about", { headers: { authorization: "Bearer test" } })
  await settle()
  assert.equal(stored.size, 0)
})

test("the key holds the clean URL and the build id only", (t) => {
  setUp(t, () => page("page"))
  assert.equal(
    toEdgeCacheKey(`${ORIGIN}/about`).url,
    `${ORIGIN}/about?${EDGE_CACHE_KEY.BUILD_PARAM}=build-a`
  )
})
