import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"
import { getSessionCookie } from "better-auth/cookies"
import { rateLimit } from "@/lib/rate-limit"
import { isAdminRoute } from "@/utils/admin/routes"
import {
  MARKDOWN_MEDIA_TYPES,
  MARKDOWN_SUFFIX_ROUTES,
  MARKDOWN_TWIN_ROUTES,
  type MarkdownTwinRoute,
} from "@/constants/markdown-twins"
import {
  CACHED_LIST_PATHS,
  LIST_BROWSE_PREFIX,
  LIST_QUERY_KEYS,
} from "@/constants/list-pages"

const NOT_FOUND_PATH = "/_not-found"

const getClientIp = (request: NextRequest) =>
  request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
  request.headers.get("x-real-ip") ||
  "127.0.0.1"

const getComparisonSlugFromPath = (path: string): string | null => {
  if (
    path === "/producthunt-alternative" ||
    path === "/producthunt-alternative.md"
  )
    return "producthunt"
  if (path === "/uneed-alternative" || path === "/uneed-alternative.md")
    return "uneed"
  if (
    path === "/microlaunch-alternative" ||
    path === "/microlaunch-alternative.md"
  )
    return "microlaunch"
  if (path === "/betalist-alternative" || path === "/betalist-alternative.md")
    return "betalist"
  if (path === "/fazier-alternative" || path === "/fazier-alternative.md")
    return "fazier"
  const compMatch = path.match(/^\/compare\/([^/]+?)(?:\.md)?$/)
  if (compMatch && compMatch[1]) return compMatch[1]
  const altSuffixMatch = path.match(/^\/([^/]+)-alternative(?:\.md)?$/)
  if (altSuffixMatch && altSuffixMatch[1]) return altSuffixMatch[1]
  return null
}

const comparisonTwin = (slug: string) => `/api/md/compare/${slug}`

const findTwin = (routes: readonly MarkdownTwinRoute[], pathname: string) => {
  for (const route of routes) {
    const match = pathname.match(route.pattern)
    if (match) return { route, match }
  }
  return null
}

const getMarkdownTwinPath = (pathname: string): string | null => {
  const found = findTwin(MARKDOWN_TWIN_ROUTES, pathname)
  if (found) return found.route.twin(found.match)
  const compSlug = getComparisonSlugFromPath(pathname)
  return compSlug ? comparisonTwin(compSlug) : null
}

const getMarkdownAliasPath = (pathname: string): string | null => {
  const found = findTwin(MARKDOWN_TWIN_ROUTES, pathname)
  if (found) return (found.route.alias ?? found.route.twin)(found.match)
  const compSlug = getComparisonSlugFromPath(pathname)
  return compSlug ? comparisonTwin(compSlug) : null
}

const getListBrowsePath = (request: NextRequest): string | null => {
  const { pathname, searchParams, search } = request.nextUrl
  if (!CACHED_LIST_PATHS.includes(pathname)) return null
  const hasListQuery = LIST_QUERY_KEYS.some((key) => searchParams.has(key))
  return hasListQuery ? `${LIST_BROWSE_PREFIX}${pathname}${search}` : null
}

const getRateLimit = (method: string, pathname: string) => {
  const isCatalogEndpoint =
    pathname === "/api/tools" || pathname === "/api/products"
  // Free tools fan out to third-party sites and APIs on every call, so they get the tightest budget.
  if (pathname.startsWith("/api/free-tools/")) return 10
  if (pathname.startsWith("/api/admin/") && method !== "GET") return 20
  if (method === "POST") return isCatalogEndpoint ? 10 : 30
  if (
    isCatalogEndpoint ||
    pathname === "/api/categories" ||
    pathname === "/api/trending"
  ) {
    return 60
  }
  return 120
}

export const middleware = (request: NextRequest) => {
  const { pathname } = request.nextUrl
  const acceptHeader = request.headers.get("accept") ?? ""

  // Edge geolocation headers extraction
  const userCountry =
    request.headers.get("x-vercel-ip-country") ||
    request.headers.get("cf-ipcountry") ||
    ""
  const userRegion =
    request.headers.get("x-vercel-ip-country-region") ||
    request.headers.get("cf-region-code") ||
    ""

  const requestHeaders = new Headers(request.headers)
  if (userCountry) {
    requestHeaders.set("x-user-country", userCountry)
  }
  if (userRegion) {
    requestHeaders.set("x-user-region", userRegion)
  }

  const withGeoHeaders = (res: NextResponse) => {
    if (userCountry) res.headers.set("x-user-country", userCountry)
    if (userRegion) res.headers.set("x-user-region", userRegion)
    return res
  }

  const nextWithHeaders = () => {
    const res = withGeoHeaders(
      NextResponse.next({ request: { headers: requestHeaders } })
    )
    const aliasPath = getMarkdownAliasPath(pathname)
    if (aliasPath) {
      res.headers.set(
        "Link",
        `<${request.nextUrl.origin}${aliasPath}>; rel="alternate"; type="text/markdown"`
      )
      // The same URL answers with Markdown for `Accept: text/markdown`, so shared caches must key on it.
      res.headers.append("Vary", "Accept")
    }
    return res
  }

  const rewriteWithHeaders = (destinationPath: string) =>
    withGeoHeaders(
      NextResponse.rewrite(new URL(destinationPath, request.url), {
        request: { headers: requestHeaders },
      })
    )

  // Cheap first gate: no session cookie means no admin, so answer 404 without rendering. The real
  // allowlist check runs in the admin layout, every admin page and every admin API route.
  if (isAdminRoute(pathname) && !getSessionCookie(request)) {
    return rewriteWithHeaders(NOT_FOUND_PATH)
  }

  if (pathname.startsWith("/api/") && !pathname.startsWith("/api/auth/")) {
    const method = request.method.toUpperCase()
    const rateCheck = rateLimit(
      `${getClientIp(request)}:${method}:${pathname}`,
      getRateLimit(method, pathname),
      60_000
    )

    if (!rateCheck.success) {
      return new NextResponse(
        JSON.stringify({
          error: "Too many requests. Please try again later.",
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": String(rateCheck.resetSeconds),
            "X-RateLimit-Limit": String(rateCheck.limit),
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": String(rateCheck.reset),
          },
        }
      )
    }

    const response = nextWithHeaders()
    response.headers.set("X-RateLimit-Limit", String(rateCheck.limit))
    response.headers.set("X-RateLimit-Remaining", String(rateCheck.remaining))
    response.headers.set("X-RateLimit-Reset", String(rateCheck.reset))
    return response
  }

  // The browse routes only exist as rewrite targets, so a direct request gets the 404 page.
  if (pathname.startsWith(`${LIST_BROWSE_PREFIX}/`)) {
    return rewriteWithHeaders(NOT_FOUND_PATH)
  }

  // MCP alias rewrite: /.well-known/mcp -> /.well-known/mcp.json
  if (pathname === "/.well-known/mcp") {
    return rewriteWithHeaders("/.well-known/mcp.json")
  }

  if (pathname.endsWith(".md")) {
    const suffixTwin = findTwin(MARKDOWN_SUFFIX_ROUTES, pathname)
    if (suffixTwin) {
      return rewriteWithHeaders(suffixTwin.route.twin(suffixTwin.match))
    }
    const compSlug = getComparisonSlugFromPath(pathname)
    if (compSlug) return rewriteWithHeaders(comparisonTwin(compSlug))
  }

  if (MARKDOWN_MEDIA_TYPES.some((type) => acceptHeader.includes(type))) {
    const twinPath = getMarkdownTwinPath(pathname)
    if (twinPath) return rewriteWithHeaders(twinPath)
  }

  const listBrowsePath = getListBrowsePath(request)
  if (listBrowsePath) return rewriteWithHeaders(listBrowsePath)

  return nextWithHeaders()
}

export const config = {
  matcher: [
    "/api/:path*",
    "/admin",
    "/admin/:path*",
    "/.well-known/mcp",
    "/index.md",
    "/upcoming",
    "/upcoming.md",
    "/launches/:path*",
    "/tools/:path*",
    "/products/:path*",
    "/blog/:path*",
    "/makers/:path*",
    "/categories/:path*",
    "/alternatives/:path*",
    "/built-with/:path*",
    "/trending/:path*",
    "/browse/:path*",
    "/compare/:path*",
    "/glossary/:path*",
    "/guides",
    "/guides.md",
    "/guides/:path*",
    "/directories",
    "/directories.md",
    "/directories/:path*",
    "/producthunt-alternative",
    "/producthunt-alternative.md",
    "/uneed-alternative",
    "/uneed-alternative.md",
    "/microlaunch-alternative",
    "/microlaunch-alternative.md",
    "/betalist-alternative",
    "/betalist-alternative.md",
    "/devhunt-alternative",
    "/devhunt-alternative.md",
    "/codehype-alternative",
    "/codehype-alternative.md",
    "/scrolllaunch-alternative",
    "/scrolllaunch-alternative.md",
    "/tinylaunch-alternative",
    "/tinylaunch-alternative.md",
    "/fazier-alternative",
    "/fazier-alternative.md",
    "/pricing",
    "/faq",
    "/terms",
    "/privacy",
    "/refund",
    "/",
  ],
}
