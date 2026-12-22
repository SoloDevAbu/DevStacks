import { load } from "cheerio"
import { decodeSlug } from "../../../utils/slug"

export interface SitemapPageResponse {
  url: string
  status: number
  location?: string | null
  robotsHeader?: string | null
  html: string
}

const NOINDEX_RE = /\b(noindex|none)\b/i

const isCompletePage = (html: string) => html.includes("</html>")

const toComparableUrl = (url: string) =>
  decodeSlug(url).normalize("NFC").replace(/\/+$/, "")

export const parseSitemapUrls = (xml: string): string[] => {
  const $ = load(xml, { xml: true })
  return $("url > loc")
    .map((_, element) => $(element).text().trim())
    .get()
}

// An overloaded server answers 5xx, or 200 with the page cut off before its closing tag.
export const isTransientResponse = ({
  status,
  html,
}: Pick<SitemapPageResponse, "status" | "html">): boolean =>
  status >= 500 || (status === 200 && !isCompletePage(html))

// Every sitemap URL must answer 200 itself, be indexable and name itself as the canonical.
export const findSitemapPageProblems = ({
  url,
  status,
  location,
  robotsHeader,
  html,
}: SitemapPageResponse): string[] => {
  if (status !== 200) {
    return [location ? `status ${status} to ${location}` : `status ${status}`]
  }
  if (!isCompletePage(html)) return ["page cut off before </html>"]

  const $ = load(html)
  const robotsMeta = $('meta[name="robots" i], meta[name="googlebot" i]')
    .map((_, element) => $(element).attr("content") ?? "")
    .get()
    .join(",")
  const canonical = $('link[rel="canonical"]').attr("href")

  return [
    NOINDEX_RE.test(robotsHeader ?? "") && `noindex header: ${robotsHeader}`,
    NOINDEX_RE.test(robotsMeta) && `noindex meta: ${robotsMeta}`,
    !canonical && "canonical missing",
    canonical &&
      toComparableUrl(canonical) !== toComparableUrl(url) &&
      `canonical points to ${canonical}`,
  ].filter((problem): problem is string => Boolean(problem))
}
