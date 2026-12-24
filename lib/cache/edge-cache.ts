// Imported by worker.ts, which wrangler bundles outside Next.js, so only relative imports here.
import {
  EDGE_API_CACHE,
  EDGE_CACHE_GONE_STATUSES,
  EDGE_CACHE_KEY,
  EDGE_HTML_CACHE,
  EDGE_HTML_CACHE_BYPASS_COOKIES,
  EDGE_HTML_CACHE_BYPASS_HEADERS,
  EDGE_HTML_CACHE_EXCLUDED_PREFIXES,
  EDGE_HTML_CACHE_IGNORED_PARAM_PREFIXES,
  EDGE_HTML_CACHE_IGNORED_PARAMS,
  EDGE_HTML_CACHE_STRIPPED_HEADERS,
  EDGE_REFRESH_LOCK_MS,
  STATIC_ASSET_PREFIX,
} from "../../constants/edge-cache"

interface ExecutionContext {
  waitUntil: (promise: Promise<unknown>) => void
}

export type FetchHandler<Env> = (
  request: Request,
  env: Env,
  ctx: ExecutionContext
) => Promise<Response>

type CacheStatus = "HIT" | "STALE" | "MISS" | "BYPASS"

interface CachePolicy {
  url: string
  freshSeconds: number
  contentType: string
}

const IGNORED_PARAMS = new Set<string>(EDGE_HTML_CACHE_IGNORED_PARAMS)
const API_PATHS = new Set<string>(EDGE_API_CACHE.PATHS)
const GONE_STATUSES = new Set<number>(EDGE_CACHE_GONE_STATUSES)

// Start time of the background refresh per URL in this isolate, so a burst of stale hits does not
// render the page once per request.
const refreshStartedAt = new Map<string, number>()

let hasLoggedMissingBuildId = false

// OpenNext sets the id while its bundle loads, so it is read per request and never at import.
const getBuildId = () => {
  const buildId = process.env.OPEN_NEXT_BUILD_ID
  if (buildId) return buildId
  if (!hasLoggedMissingBuildId) {
    hasLoggedMissingBuildId = true
    console.error("[EdgeCache] OPEN_NEXT_BUILD_ID is missing, copies are shared across builds")
  }
  return EDGE_CACHE_KEY.FALLBACK_BUILD_ID
}

// The key only identifies a stored copy. Never render it: the build parameter would reach the page.
export const toEdgeCacheKey = (cleanUrl: string) => {
  const url = new URL(cleanUrl)
  url.searchParams.set(EDGE_CACHE_KEY.BUILD_PARAM, getBuildId())
  return new Request(url, { method: "GET" })
}

const getEdgeCache = () =>
  (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default

const isIgnoredParam = (name: string) =>
  IGNORED_PARAMS.has(name) ||
  EDGE_HTML_CACHE_IGNORED_PARAM_PREFIXES.some((prefix) => name.startsWith(prefix))

const hasBypassHeader = (request: Request) =>
  EDGE_HTML_CACHE_BYPASS_HEADERS.some((header) => request.headers.has(header))

export const isInternalIsrRevalidation = (request: Request) =>
  request.method === "HEAD" &&
  request.headers.has("x-isr") &&
  request.headers.has("x-prerender-revalidate")

const getApiPolicy = (url: URL): CachePolicy | null => {
  if (url.searchParams.has(EDGE_CACHE_KEY.BUILD_PARAM)) return null
  url.searchParams.sort()
  url.hash = ""
  return {
    url: url.toString(),
    freshSeconds: EDGE_API_CACHE.FRESH_SECONDS,
    contentType: "application/json",
  }
}

const acceptsHtmlOrAny = (accept: string) => {
  const lower = accept.toLowerCase().trim()
  if (!lower) return true
  if (lower.includes("markdown")) return false
  if (lower.includes("text/html") || lower.includes("application/xhtml+xml")) {
    return true
  }
  if (
    lower.includes("application/json") ||
    lower.includes("application/xml") ||
    lower.includes("text/xml") ||
    lower.includes("application/rss+xml") ||
    lower.includes("text/plain")
  ) {
    return false
  }
  return lower.includes("*/*")
}

const getHtmlPolicy = (request: Request, url: URL): CachePolicy | null => {
  if (url.pathname.includes(".")) return null
  const isExcluded = EDGE_HTML_CACHE_EXCLUDED_PREFIXES.some(
    (prefix) => url.pathname === prefix || url.pathname.startsWith(`${prefix}/`)
  )
  if (isExcluded) return null

  const accept = request.headers.get("accept") ?? ""
  if (!acceptsHtmlOrAny(accept)) return null

  const cookie = request.headers.get("cookie") ?? ""
  if (EDGE_HTML_CACHE_BYPASS_COOKIES.some((name) => cookie.includes(name))) return null

  const params = [...url.searchParams.keys()]
  if (params.some((name) => !isIgnoredParam(name))) return null

  url.search = ""
  url.hash = ""
  return {
    url: url.toString(),
    freshSeconds: EDGE_HTML_CACHE.FRESH_SECONDS,
    contentType: "text/html",
  }
}

// Returns how the request is cached, or null when it must reach OpenNext.
const getCachePolicy = (request: Request, url: URL): CachePolicy | null => {
  if (
    (request.method !== "GET" && request.method !== "HEAD") ||
    hasBypassHeader(request) ||
    isInternalIsrRevalidation(request)
  ) {
    return null
  }
  return API_PATHS.has(url.pathname) ? getApiPolicy(url) : getHtmlPolicy(request, url)
}

const isCacheableResponse = (response: Response, policy: CachePolicy) => {
  const cacheControl = response.headers.get("cache-control") ?? ""
  return (
    response.status === 200 &&
    (response.headers.get("content-type") ?? "").includes(policy.contentType) &&
    !response.headers.has("set-cookie") &&
    !/private|no-store|no-cache/.test(cacheControl)
  )
}

const isGoneOrPrivate = (response: Response) =>
  response.ok || GONE_STATUSES.has(response.status)

const isFresh = (cached: Response, policy: CachePolicy) => {
  const storedAt = Number(cached.headers.get(EDGE_HTML_CACHE.STORED_AT_HEADER))
  return Date.now() - storedAt < policy.freshSeconds * 1000
}

const withStatus = (response: Response, status: CacheStatus) => {
  const headers = new Headers(response.headers)
  headers.set(EDGE_HTML_CACHE.STATUS_HEADER, status)
  headers.delete(EDGE_HTML_CACHE.STORED_AT_HEADER)
  const originCacheControl = headers.get(EDGE_HTML_CACHE.ORIGIN_CACHE_CONTROL_HEADER)
  if (originCacheControl !== null) {
    headers.set("cache-control", originCacheControl)
    headers.delete(EDGE_HTML_CACHE.ORIGIN_CACHE_CONTROL_HEADER)
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

// The stored copy carries its own TTL for the Cache API; the visitor still gets the header OpenNext
// chose, restored from ORIGIN_CACHE_CONTROL_HEADER on the way out.
const toStoredCopy = (response: Response) => {
  const headers = new Headers(response.headers)
  EDGE_HTML_CACHE_STRIPPED_HEADERS.forEach((header) => headers.delete(header))
  headers.set(EDGE_HTML_CACHE.ORIGIN_CACHE_CONTROL_HEADER, headers.get("cache-control") ?? "")
  headers.set(EDGE_HTML_CACHE.STORED_AT_HEADER, String(Date.now()))
  headers.set("cache-control", `public, s-maxage=${EDGE_HTML_CACHE.STALE_SECONDS}`)
  return new Response(response.body, { status: response.status, headers })
}

const store = (cache: Cache, key: Request, response: Response) =>
  cache
    .put(key, toStoredCopy(response))
    .catch((error: unknown) => console.error("[EdgeCache] put failed:", error))

// Renders the URL again and replaces the stored copy. A URL that is gone or no longer public is
// dropped so the stale copy is not served for the rest of STALE_SECONDS. A failed render keeps the
// copy, because an old page is better than an error.
const refresh = async <Env>(
  handler: FetchHandler<Env>,
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  cache: Cache,
  key: Request,
  policy: CachePolicy
) => {
  const startedAt = Date.now()
  const lockedAt = refreshStartedAt.get(key.url)
  if (lockedAt !== undefined && startedAt - lockedAt < EDGE_REFRESH_LOCK_MS) return
  refreshStartedAt.set(key.url, startedAt)
  try {
    // Without the visitor's validators OpenNext answers 200 with a body instead of a 304.
    const headers = new Headers(request.headers)
    headers.delete("if-none-match")
    headers.delete("if-modified-since")
    const response = await handler(new Request(policy.url, { method: "GET", headers }), env, ctx)
    if (isCacheableResponse(response, policy)) {
      await store(cache, key, response)
    } else {
      ctx.waitUntil(response.body?.cancel().catch(() => undefined) ?? Promise.resolve())
      if (isGoneOrPrivate(response)) await cache.delete(key)
    }
  } catch (error) {
    console.error("[EdgeCache] refresh failed:", error)
  } finally {
    if (refreshStartedAt.get(key.url) === startedAt) refreshStartedAt.delete(key.url)
  }
}

const missingAssetResponse = () =>
  new Response("Not found", {
    status: 404,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  })

export const withEdgeCache =
  <Env>(handler: FetchHandler<Env>): FetchHandler<Env> =>
  async (request, env, ctx) => {
    const url = new URL(request.url)
    if (url.pathname.startsWith(STATIC_ASSET_PREFIX)) return missingAssetResponse()

    const cache = getEdgeCache()
    const policy = cache ? getCachePolicy(request, url) : null
    if (!cache || !policy) return handler(request, env, ctx)

    const key = toEdgeCacheKey(policy.url)
    const cached = await cache.match(key).catch(() => undefined)
    if (cached) {
      const fresh = isFresh(cached, policy)
      if (!fresh) {
        ctx.waitUntil(refresh(handler, request, env, ctx, cache, key, policy))
      }
      const status: CacheStatus = fresh ? "HIT" : "STALE"
      if (request.method === "HEAD") {
        ctx.waitUntil(cached.body?.cancel().catch(() => undefined) ?? Promise.resolve())
        return withStatus(
          new Response(null, {
            status: cached.status,
            statusText: cached.statusText,
            headers: cached.headers,
          }),
          status
        )
      }
      return withStatus(cached, status)
    }

    if (request.method === "HEAD") return handler(request, env, ctx)

    const response = await handler(request, env, ctx)
    if (!isCacheableResponse(response, policy)) return withStatus(response, "BYPASS")

    const [forVisitor, forCache] = response.body
      ? response.body.tee()
      : [null, null]
    ctx.waitUntil(store(cache, key, new Response(forCache, response)))
    return withStatus(new Response(forVisitor, response), "MISS")
  }
