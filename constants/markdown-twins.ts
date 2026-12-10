import { GUIDE_SLUGS } from "@/constants/guides/slugs"
import { ROUTES } from "@/constants/routes"

export interface MarkdownTwinRoute {
  pattern: RegExp
  // Internal route that renders the markdown representation.
  twin: (match: RegExpMatchArray) => string
  // Public URL advertised in the `Link: rel=alternate` header (defaults to the twin).
  alias?: (match: RegExpMatchArray) => string
}

const GUIDE_SLUG_PATTERN = Object.values(GUIDE_SLUGS).join("|")

// Every HTML route with a markdown representation, shared by `Accept: text/markdown` negotiation
// and the `Link` header so the two can never disagree.
export const MARKDOWN_TWIN_ROUTES: readonly MarkdownTwinRoute[] = [
  {
    pattern: /^\/$/,
    twin: () => ROUTES.MARKDOWN_HOME,
    alias: () => ROUTES.HOME_MARKDOWN_ALIAS,
  },
  {
    pattern: /^\/upcoming$/,
    twin: () => ROUTES.UPCOMING_MARKDOWN,
    alias: () => `${ROUTES.UPCOMING}.md`,
  },
  {
    pattern: /^\/(tools|products)\/category\/([^/]+)$/,
    twin: ([, section, slug]) => `/api/md/${section}/category/${slug}`,
  },
  {
    pattern: /^\/(alternatives|built-with)\/([^/]+)$/,
    twin: ([, section, slug]) => `/api/md/${section}/${slug}`,
  },
  {
    pattern: /^\/(tools|products|blog|makers|glossary)\/(?!categories$)([^/.]+)$/,
    twin: ([, section, slug]) => `/api/md/${section}/${slug}`,
    alias: ([, section, slug]) => `/${section}/${slug}.md`,
  },
  {
    pattern: /^\/launches\/(\d{4})\/week-(\d{1,2})$/,
    twin: ([, year, week]) =>
      ROUTES.LAUNCH_WEEK_MARKDOWN(Number(year), Number(week)),
    alias: ([, year, week]) =>
      `${ROUTES.LAUNCH_WEEK(Number(year), Number(week))}.md`,
  },
  {
    pattern: /^\/producthunt-alternatives$/,
    twin: () => ROUTES.PRODUCTHUNT_ALTERNATIVES_MARKDOWN,
    alias: () => `${ROUTES.PRODUCTHUNT_ALTERNATIVES}.md`,
  },
  {
    pattern: /^\/(guides|directories)$/,
    twin: ([, section]) => `/api/md/${section}`,
    alias: ([, section]) => `/${section}.md`,
  },
  {
    pattern: new RegExp(`^/guides/(${GUIDE_SLUG_PATTERN})$`),
    twin: ([, slug]) => `/api/md/guides/${slug}`,
    alias: ([, slug]) => `${ROUTES.GUIDE(slug)}.md`,
  },
  {
    pattern: /^\/(directories|compare)\/(?!link-check-report$)([^/.]+)$/,
    twin: ([, section, slug]) => `/api/md/${section}/${slug}`,
    alias: ([, section, slug]) => `/${section}/${slug}.md`,
  },
  {
    pattern: /^\/(pricing|faq|terms|privacy|refund)$/,
    twin: ([, page]) => `/${page}.md`,
  },
]

// `.md` aliases that are not real routes: `/tools/<slug>.md` → `/api/md/tools/<slug>`.
export const MARKDOWN_SUFFIX_ROUTES: readonly MarkdownTwinRoute[] = [
  {
    pattern: /^\/index\.md$/,
    twin: () => ROUTES.MARKDOWN_HOME,
  },
  {
    pattern: /^\/upcoming\.md$/,
    twin: () => ROUTES.UPCOMING_MARKDOWN,
  },
  {
    pattern: /^\/(tools|products|blog|makers|glossary)\/([^/]+)\.md$/,
    twin: ([, section, slug]) => `/api/md/${section}/${slug}`,
  },
  {
    pattern: /^\/producthunt-alternatives\.md$/,
    twin: () => ROUTES.PRODUCTHUNT_ALTERNATIVES_MARKDOWN,
  },
  {
    pattern: /^\/(guides|directories)\.md$/,
    twin: ([, section]) => `/api/md/${section}`,
  },
  {
    pattern: new RegExp(`^/guides/(${GUIDE_SLUG_PATTERN})\\.md$`),
    twin: ([, slug]) => `/api/md/guides/${slug}`,
  },
  {
    pattern: /^\/(directories|compare)\/([^/]+)\.md$/,
    twin: ([, section, slug]) => `/api/md/${section}/${slug}`,
  },
  {
    pattern: /^\/launches\/(\d{4})\/week-(\d{1,2})\.md$/,
    twin: ([, year, week]) =>
      ROUTES.LAUNCH_WEEK_MARKDOWN(Number(year), Number(week)),
  },
]

export const MARKDOWN_MEDIA_TYPES = ["text/markdown", "text/x-markdown"] as const
