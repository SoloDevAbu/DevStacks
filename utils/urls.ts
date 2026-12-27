import { isPaidTier, type Tier } from "@/constants/plans"
import { SITE_CONFIG } from "@/constants/site"
import { ROUTES } from "@/constants/routes"
import { decodeSlug } from "@/utils/slug"

export const toAbsoluteUrl = (path: string): string =>
  path.startsWith("http") ? path : `${SITE_CONFIG.url}${path}`

// Some route helpers encode a slug that may already be encoded, so one decode is not always enough.
const decodeFully = (segment: string): string => {
  const decoded = decodeSlug(segment)
  return decoded === segment ? segment : decodeFully(decoded)
}

export const decodePath = (path: string): string =>
  path.split("/").map(decodeFully).join("/")

// Encodes each segment exactly once, however many times the path was encoded before.
export const encodePath = (path: string): string =>
  decodePath(path).split("/").map(encodeURIComponent).join("/")

export const getListingPath = (item: {
  itemKind: "tool" | "product"
  slug: string
}): string =>
  item.itemKind === "tool" ? ROUTES.TOOL(item.slug) : ROUTES.PRODUCT(item.slug)

const HTTP_SCHEME_RE = /^https?:\/\//i

export const safeHttpHref = (rawUrl?: string | null): string | null => {
  if (!rawUrl) return null
  const trimmed = rawUrl.trim()
  if (!trimmed) return null
  try {
    const candidate = HTTP_SCHEME_RE.test(trimmed)
      ? trimmed
      : trimmed.includes(":")
        ? trimmed
        : `https://${trimmed}`
    const parsed = new URL(candidate)
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null
    }
    return parsed.toString()
  } catch {
    return null
  }
}

export const getDemoVideoEmbed = (
  rawUrl?: string | null
): { kind: "iframe" | "video"; src: string } | null => {
  const safe = safeHttpHref(rawUrl)
  if (!safe) return null

  try {
    const parsed = new URL(safe)
    const host = parsed.hostname.toLowerCase()

    if (
      host === "youtube.com" ||
      host === "www.youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtu.be"
    ) {
      let videoId = ""
      if (host === "youtu.be") {
        videoId = parsed.pathname.replace(/^\/+/, "").split("/")[0] ?? ""
      } else if (parsed.pathname.startsWith("/embed/")) {
        videoId = parsed.pathname.slice("/embed/".length).split("/")[0] ?? ""
      } else {
        videoId = parsed.searchParams.get("v") ?? ""
      }
      if (!/^[A-Za-z0-9_-]{6,32}$/.test(videoId)) return null
      return {
        kind: "iframe",
        src: `https://www.youtube.com/embed/${encodeURIComponent(videoId)}`,
      }
    }

    if (host === "loom.com" || host === "www.loom.com") {
      const match = parsed.pathname.match(/^\/(?:share|embed)\/([A-Za-z0-9]+)$/)
      if (!match?.[1]) return null
      return {
        kind: "iframe",
        src: `https://www.loom.com/embed/${encodeURIComponent(match[1])}`,
      }
    }

    return { kind: "video", src: safe }
  } catch {
    return null
  }
}

export const getOutboundUrl = (
  rawUrl?: string | null,
  source = "launchnests"
): string => {
  const safe = safeHttpHref(rawUrl)
  if (!safe) return "#"
  try {
    const url = new URL(safe)
    url.searchParams.set("ref", source)
    url.searchParams.set("utm_source", source)
    return url.toString()
  } catch {
    return "#"
  }
}

export const isDoFollow = (
  tier?: string | Tier | null,
  badgeVerified?: boolean
): boolean => isPaidTier(tier) || Boolean(badgeVerified)

// One dofollow link per listing: only the detail-page Visit/Website links use this. Cards, feeds
// and secondary links stay nofollow so equity concentrates on the canonical listing page.
export const getLinkRel = (
  tier?: string | Tier | null,
  badgeVerified?: boolean
): string => {
  if (isDoFollow(tier, badgeVerified)) {
    return "noopener noreferrer"
  }
  return "noopener noreferrer nofollow"
}

export const getCleanDomain = (websiteUrl?: string | null): string | null => {
  if (!websiteUrl) return null
  try {
    const trimmed = websiteUrl.trim()
    if (!trimmed) return null
    const raw = HTTP_SCHEME_RE.test(trimmed)
      ? trimmed
      : `https://${trimmed}`
    const parsed = new URL(raw)
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null
    }
    const hostname = parsed.hostname
      .replace(/^www\./i, "")
      .replace(/\.+$/, "")
      .toLowerCase()
    if (!hostname || !hostname.includes(".")) return null
    return hostname
  } catch {
    return null
  }
}

export const getFaviconUrl = (websiteUrl?: string | null): string | null => {
  const domain = getCleanDomain(websiteUrl)
  if (!domain) return null
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`
}

export const getDuckDuckGoFaviconUrl = (
  websiteUrl?: string | null
): string | null => {
  const domain = getCleanDomain(websiteUrl)
  if (!domain) return null
  return `https://icons.duckduckgo.com/ip3/${domain}.ico`
}

const SITEMAP_PRODUCTION_ORIGIN = "https://www.launchnests.com"

export const normalizeSitemapUrl = (rawUrlOrPath: string): string => {
  if (!rawUrlOrPath) return SITEMAP_PRODUCTION_ORIGIN

  let str = rawUrlOrPath.trim()

  // Handle concatenated duplicate protocols/origins (e.g. https://www.launchnests.comhttps://www.launchnests.com/path)
  const lastHttpIndex = str.lastIndexOf("http://")
  const lastHttpsIndex = str.lastIndexOf("https://")
  const lastIndex = Math.max(lastHttpIndex, lastHttpsIndex)
  if (lastIndex > 0) {
    str = str.slice(lastIndex)
  }

  // Remove the protocol and host if present to extract purely the path
  str = str.replace(/^https?:\/\/[^/\s?#]+/i, "")

  // Normalize duplicate slashes in the path portion while preserving query parameters
  const [pathPart, ...queryParts] = str.split("?")
  const cleanPath = pathPart.replace(/\/+/g, "/")
  const queryString = queryParts.length > 0 ? `?${queryParts.join("?")}` : ""
  str = `${cleanPath}${queryString}`

  if (!str.startsWith("/")) {
    str = `/${str}`
  }

  if (str === "/" || str === "") {
    return SITEMAP_PRODUCTION_ORIGIN
  }

  return `${SITEMAP_PRODUCTION_ORIGIN}${str}`
}

export const getCategoryPath = (
  itemKind: "tool" | "product",
  categorySlug?: string | null
): string => {
  if (itemKind === "tool") {
    return categorySlug ? ROUTES.TOOL_CATEGORY(categorySlug) : ROUTES.TOOL_CATEGORIES
  }
  return categorySlug
    ? ROUTES.PRODUCT_CATEGORY(categorySlug)
    : ROUTES.PRODUCT_CATEGORIES
}

// A category has a product page and a tool page. Links that name the category alone open whichever
// page has more listings.
export const getMainCategoryPath = ({
  slug,
  toolCount,
  productCount,
}: {
  slug: string
  toolCount: number
  productCount: number
}): string => getCategoryPath(toolCount > productCount ? "tool" : "product", slug)

// User-submitted profile links and third-party assistant links pass no ranking signal.
export const UGC_LINK_REL = "noopener noreferrer nofollow ugc"
export const NOFOLLOW_LINK_REL = "noopener noreferrer nofollow"

const TRACKING_QUERY_PARAMS = new Set([
  "ref",
  "source",
  "fbclid",
  "gclid",
  "_ga",
  "_gl",
])

export const normalizeCanonicalUrl = (rawUrl: string): string => {
  const trimmed = rawUrl.trim()
  if (!trimmed) return ""

  try {
    const withScheme = HTTP_SCHEME_RE.test(trimmed)
      ? trimmed
      : trimmed.includes("://") || /^[a-z][a-z0-9+.-]*:/i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`
    const parsed = new URL(withScheme)

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return trimmed
    }

    const hostname = parsed.hostname
      .toLowerCase()
      .replace(/\.+$/, "")
      .replace(/^www\./, "")
    if (!hostname) return trimmed

    const port =
      parsed.port === "443" || parsed.port === "80" ? "" : parsed.port
    const host = port ? `${hostname}:${port}` : hostname

    const collapsedPath = parsed.pathname.replace(/\/+/g, "/")
    const rawPath = collapsedPath.replace(/\/+$/, "")
    const pathname = rawPath === "" ? "" : rawPath

    const keptParams = new URLSearchParams()
    parsed.searchParams.forEach((val, key) => {
      const lower = key.toLowerCase()
      if (!lower.startsWith("utm_") && !TRACKING_QUERY_PARAMS.has(lower)) {
        keptParams.append(key, val)
      }
    })
    keptParams.sort()
    const queryString = keptParams.toString()

    return `https://${host}${pathname}${queryString ? `?${queryString}` : ""}`
  } catch {
    return trimmed
  }
}
