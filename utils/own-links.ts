import { SITE_CONFIG } from "@/constants/site"

interface ListingLinks {
  websiteUrl?: string | null
  githubUrl?: string | null
  demoVideoUrl?: string | null
}

export const getOwnUrls = ({
  websiteUrl,
  githubUrl,
  demoVideoUrl,
}: ListingLinks): string[] =>
  [websiteUrl, githubUrl, demoVideoUrl].filter((url): url is string => Boolean(url))

const parseUrl = (url: string): URL | null => {
  try {
    return new URL(url)
  } catch {
    return null
  }
}

const hostOf = ({ hostname }: URL) => hostname.toLowerCase().replace(/^www\./, "")

const pathOf = ({ pathname }: URL) => pathname.replace(/\/+$/, "").toLowerCase()

export const isSiteUrl = (url: URL): boolean =>
  hostOf(url) === hostOf(new URL(SITE_CONFIG.url))

// The address itself or a page below it. The host alone is not enough: a repository on github.com
// does not make every page of github.com the maker's own.
export const isOwnUrl = (href: string, ownUrls: readonly string[]): boolean => {
  const url = parseUrl(href)
  if (!url || !/^https?:$/.test(url.protocol)) return false

  return ownUrls.some((ownUrl) => {
    const own = parseUrl(ownUrl)
    if (!own || hostOf(own) !== hostOf(url)) return false
    if (pathOf(own) === pathOf(url)) return !url.search || url.search === own.search
    return pathOf(url).startsWith(`${pathOf(own)}/`)
  })
}
