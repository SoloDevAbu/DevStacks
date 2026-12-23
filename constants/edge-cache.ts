// Anonymous HTML is identical for every visitor (auth state is resolved client-side), so the Worker
// can answer repeat requests from the colo's Cache API before OpenNext runs. That skips the R2 read,
// the Durable Object tag checks and the ETag hash of a 300-600 KB page on every hit. Edits show up
// once the entry is older than FRESH_SECONDS: the next visitor still gets the stored copy instantly
// while the Worker refreshes it in the background. Entries are kept for STALE_SECONDS so a
// low-traffic colo keeps answering from cache instead of running the full OpenNext path on the
// Free plan's 10 ms CPU budget.
export const EDGE_HTML_CACHE = {
  FRESH_SECONDS: 900,
  STALE_SECONDS: 7 * 24 * 60 * 60,
  STATUS_HEADER: "x-edge-cache",
  STORED_AT_HEADER: "x-edge-stored-at",
  ORIGIN_CACHE_CONTROL_HEADER: "x-edge-origin-cache-control",
} as const

// Every stored copy is keyed by its build, because a page only works with the JS and CSS files of
// the build that rendered it, and a deploy removes the previous build's files. Visitors cannot
// reach a key directly: a request that carries BUILD_PARAM bypasses the cache.
export const EDGE_CACHE_KEY = {
  BUILD_PARAM: "__build",
  FALLBACK_BUILD_ID: "no-build-id",
} as const

// A refresh that was killed part way never releases its lock, so older locks are ignored.
export const EDGE_REFRESH_LOCK_MS = 30_000

// Answers that mean the page itself is gone or has moved, so its stored copy must go too. Any other
// failure is treated as temporary and keeps the copy.
export const EDGE_CACHE_GONE_STATUSES = [
  301, 302, 303, 307, 308, 404, 410,
] as const

// Cloudflare serves existing files here without running the Worker, so a request that arrives is for
// a file that does not exist.
export const STATIC_ASSET_PREFIX = "/_next/static/"

// Campaign and click-tracking parameters never change the rendered page, so they are dropped from
// the cache key. Any other query parameter (search, filters, pagination) still bypasses the cache.
export const EDGE_HTML_CACHE_IGNORED_PARAMS = [
  "gclid",
  "gbraid",
  "wbraid",
  "fbclid",
  "msclkid",
  "twclid",
  "li_fat_id",
  "igshid",
  "ref",
  "ref_src",
  "ref_url",
  "source",
  "_ga",
  "_gl",
] as const

export const EDGE_HTML_CACHE_IGNORED_PARAM_PREFIXES = ["utm_", "mc_"] as const

// Public JSON endpoints the layout fetches on every page view (sidebar ad, featured launches and
// last week's winners). Their answer depends only on the query string, so each query variant is
// cached for FRESH_SECONDS and served stale while it refreshes.
export const EDGE_API_CACHE = {
  PATHS: ["/api/ads", "/api/launches/premium", "/api/launches/winners"],
  FRESH_SECONDS: 300,
} as const

// Pages that read cookies, sessions or request headers on the server, plus everything that is not
// a public page. Each entry matches itself and everything below it ("/launch" does not match
// "/launches").
export const EDGE_HTML_CACHE_EXCLUDED_PREFIXES = [
  "/api",
  "/admin",
  "/dashboard",
  "/submit",
  "/login",
  "/sign-in",
  "/sign-up",
  "/register",
  "/launch",
  "/add-product",
  "/checkout",
  "/browse",
  // The upgrade dialog states the amount to pay, so an old copy must not outlive a price change.
  "/pricing",
  "/_next",
  "/v1",
  "/.well-known",
] as const

// Client navigations, server actions and authenticated requests must reach Next.js.
// Internal ISR HEAD revalidations are checked separately (method + x-isr + x-prerender-revalidate).
export const EDGE_HTML_CACHE_BYPASS_HEADERS = [
  "rsc",
  "next-router-prefetch",
  "next-router-state-tree",
  "next-action",
  "authorization",
] as const

export const EDGE_HTML_CACHE_BYPASS_COOKIES = [
  "__prerender_bypass",
  "__next_preview_data",
] as const

// Middleware echoes the visitor's geolocation onto responses; a shared copy must not carry them.
export const EDGE_HTML_CACHE_STRIPPED_HEADERS = [
  "set-cookie",
  "x-user-country",
  "x-user-region",
] as const
