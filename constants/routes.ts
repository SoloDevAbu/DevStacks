// Query params on /submit after an in-flow listing checkout returns from the payment provider.
export const SUBMIT_LAUNCH_PARAMS = {
  ID: "launched",
  TYPE: "launchedType",
  TIER: "launchedTier",
  WEEK: "launchedWeek",
} as const

// Query params that open /submit with choices already made, e.g. from pricing or a full week.
export const SUBMIT_ENTRY_PARAMS = {
  TYPE: "type",
  TIER: "tier",
  WEEK: "week",
  RESUME: "resume",
} as const

export const SUBMIT_RESUME_SCHEDULE = "schedule"

// Query params on /submit after buying a launch credit before submitting anything.
export const SUBMIT_PREPAID_PARAMS = {
  UNLOCKED: "unlocked",
  PAYMENT_ID: "payment_id",
} as const

// Set on the page a buyer returns to after buying a launch pack.
export const PACK_RETURN_PARAM = "pack"

export interface SubmitWeek {
  year: number
  week: number
}

const WEEK_PARAM_PATTERN = /^(\d{4})-(\d{1,2})$/

export const formatWeekParam = ({ year, week }: SubmitWeek): string =>
  `${year}-${week}`

export const parseWeekParam = (
  value: string | null | undefined
): SubmitWeek | null => {
  const match = value?.match(WEEK_PARAM_PATTERN)
  if (!match) return null
  const week = Number(match[2])
  return week >= 1 && week <= 53 ? { year: Number(match[1]), week } : null
}

// Query params that open a listing's dialog on the dashboard list, used by links in emails.
export const DASHBOARD_LISTING_PARAMS = {
  UPGRADE: "upgrade",
  BADGE: "badge",
} as const

export const ROUTES = {
  HOME: "/",
  UPCOMING: "/upcoming",
  UPCOMING_MARKDOWN: "/api/md/upcoming",
  DISCOVER_POPULAR_BUILDING_BLOCKS: "/discover/popular-building-blocks",
  LAUNCH_WEEK: (year: number, week: number) => `/launches/${year}/week-${week}`,
  LAUNCH_WEEK_MARKDOWN: (year: number, week: number) =>
    `/api/md/launches/${year}/week-${week}`,
  TRENDING: "/trending",
  PRICING: "/pricing",
  ABOUT: "/about",
  SUBMIT: "/submit",
  SUBMIT_PRODUCT: "/submit?type=product",
  SUBMIT_TOOL: "/submit?type=tool",
  SUBMIT_ENTRY: ({
    type,
    tier,
    week,
    resumeSchedule,
  }: {
    type?: "product" | "tool"
    tier?: string
    week?: SubmitWeek
    resumeSchedule?: boolean
  } = {}) => {
    const params = new URLSearchParams({
      ...(type && { [SUBMIT_ENTRY_PARAMS.TYPE]: type }),
      ...(tier && { [SUBMIT_ENTRY_PARAMS.TIER]: tier }),
      ...(week && { [SUBMIT_ENTRY_PARAMS.WEEK]: formatWeekParam(week) }),
      ...(resumeSchedule && {
        [SUBMIT_ENTRY_PARAMS.RESUME]: SUBMIT_RESUME_SCHEDULE,
      }),
    }).toString()
    return params ? `/submit?${params}` : "/submit"
  },
  SUBMIT_PREPAID_RETURN: (paymentId: string, tier: string) =>
    `/submit?${new URLSearchParams({
      [SUBMIT_PREPAID_PARAMS.UNLOCKED]: "true",
      [SUBMIT_PREPAID_PARAMS.PAYMENT_ID]: paymentId,
      [SUBMIT_ENTRY_PARAMS.TIER]: tier,
    })}`,
  SUBMIT_PACK_RETURN: (tier: string) =>
    `/submit?${new URLSearchParams({
      [SUBMIT_PREPAID_PARAMS.UNLOCKED]: "true",
      [SUBMIT_ENTRY_PARAMS.TIER]: tier,
      [PACK_RETURN_PARAM]: "true",
    })}`,
  DASHBOARD_PACK_RETURN: `/dashboard?${PACK_RETURN_PARAM}=true`,
  DASHBOARD_UPGRADE_RETURN: (
    itemId: string,
    itemType: "product" | "tool",
    tier: string
  ) =>
    `/dashboard/${itemType === "tool" ? "tools" : "products"}?${new URLSearchParams(
      { upgraded: "true", id: itemId, [SUBMIT_ENTRY_PARAMS.TIER]: tier }
    )}`,
  SUBMIT_LAUNCH_RESULT: (
    itemId: string,
    itemType: "product" | "tool",
    tier: string,
    week?: SubmitWeek
  ) =>
    `/submit?${new URLSearchParams({
      [SUBMIT_LAUNCH_PARAMS.ID]: itemId,
      [SUBMIT_LAUNCH_PARAMS.TYPE]: itemType,
      [SUBMIT_LAUNCH_PARAMS.TIER]: tier,
      ...(week && { [SUBMIT_LAUNCH_PARAMS.WEEK]: formatWeekParam(week) }),
    })}`,
  SUBMIT_PRODUCT_WITH_TOOL: (toolSlug: string) =>
    `/submit?type=product&tool=${encodeURIComponent(toolSlug)}`,
  SHOWCASE: "/submit?type=product",
  SHOWCASE_TOOL: (toolSlug: string) =>
    `/submit?type=product&tool=${encodeURIComponent(toolSlug)}`,
  CATEGORIES: "/categories",
  PRODUCTS: "/products",
  PRODUCT: (slug: string) => `/products/${slug}`,
  PRODUCT_CATEGORIES: "/products/categories",
  PRODUCT_CATEGORY: (slug: string) =>
    `/products/category/${encodeURIComponent(slug)}`,
  PRODUCT_CATEGORY_PATTERN: "/products/category/[slug]",
  TOOLS: "/tools",
  TOOL: (slug: string) => `/tools/${slug}`,
  TOOL_CATEGORIES: "/tools/categories",
  TOOL_CATEGORY: (slug: string) =>
    `/tools/category/${encodeURIComponent(slug)}`,
  TOOL_CATEGORY_PATTERN: "/tools/category/[slug]",
  ALTERNATIVES_HUB: "/alternatives",
  ALTERNATIVES: (slug: string) => `/alternatives/${encodeURIComponent(slug)}`,
  PRODUCTHUNT_ALTERNATIVE: "/producthunt-alternative",
  PRODUCTHUNT_ALTERNATIVES: "/producthunt-alternatives",
  PRODUCTHUNT_ALTERNATIVES_MARKDOWN: "/api/md/producthunt-alternatives",
  DEVHUNT_ALTERNATIVE: "/devhunt-alternative",
  CODEHYPE_ALTERNATIVE: "/codehype-alternative",
  SCROLLLAUNCH_ALTERNATIVE: "/scrolllaunch-alternative",
  TINYLAUNCH_ALTERNATIVE: "/tinylaunch-alternative",
  FAZIER_ALTERNATIVE: "/fazier-alternative",
  UNEED_ALTERNATIVE: "/uneed-alternative",
  MICROLAUNCH_ALTERNATIVE: "/microlaunch-alternative",
  BETALIST_ALTERNATIVE: "/betalist-alternative",
  PEERLIST_ALTERNATIVE: "/peerlist-alternative",
  SMOLLAUNCH_ALTERNATIVE: "/smollaunch-alternative",
  SAAS_DIRECTORY: "/saas-directory",
  PRODUCT_LAUNCH_PLATFORM: "/product-launch-platform",
  GUIDE_SAAS_DIRECTORIES: "/guides/free-saas-directories-for-backlinks-2026",
  GUIDE_AI_DIRECTORIES: "/guides/ai-tool-directories-for-backlinks-2026",
  DIRECTORIES: "/directories",
  DIRECTORIES_DOFOLLOW: "/directories/dofollow",
  DIRECTORIES_FREE_DOFOLLOW: "/directories/free-dofollow",
  DIRECTORIES_LINK_CHECK_REPORT: "/directories/link-check-report",
  DIRECTORY: (slug: string) => `/directories/${encodeURIComponent(slug)}`,
  GUIDE_LAUNCH_DEVTOOLS: "/guides/where-to-launch-developer-tools-2026",
  GUIDES: "/guides",
  GUIDE: (slug: string) => `/guides/${encodeURIComponent(slug)}`,
  BLOG: "/blog",
  BLOG_POST: (slug: string) => `/blog/${encodeURIComponent(slug)}`,
  BLOG_POST_PATTERN: "/blog/[slug]",
  BLOG_PREVIEW: (slug: string) =>
    `/api/blog-preview?slug=${encodeURIComponent(slug)}`,
  ADMIN: "/admin",
  ADMIN_SUBMISSIONS: "/admin/submissions",
  ADMIN_SUBMISSION: (type: string, id: string) =>
    `/admin/submissions/${encodeURIComponent(type)}/${encodeURIComponent(id)}`,
  ADMIN_STORIES: "/admin/stories",
  ADMIN_EDITS: "/admin/edits",
  ADMIN_EDIT: (id: string) => `/admin/edits/${encodeURIComponent(id)}`,
  ADMIN_CLAIMS: "/admin/claims",
  ADMIN_LAUNCHES: "/admin/launches",
  ADMIN_PAYMENTS: "/admin/payments",
  ADMIN_ADS: "/admin/ads",
  ADMIN_FREE_REASONS: "/admin/free-reasons",
  ADMIN_REWARDS: "/admin/rewards",
  ADMIN_AUDIT: "/admin/audit",
  COMPARE_HUB: "/compare",
  GLOSSARY: "/glossary",
  FREE_TOOLS: "/free-tools",
  FREE_TOOL: (slug: string) => `/free-tools/${encodeURIComponent(slug)}`,
  GLOSSARY_TERM: (slug: string) => `/glossary/${encodeURIComponent(slug)}`,
  COMPARE: (slug: string) => `/compare/${encodeURIComponent(slug)}`,
  BUILT_WITH: (slug: string) => `/built-with/${encodeURIComponent(slug)}`,
  PRIVACY: "/privacy",
  TERMS: "/terms",
  REFUND: "/refund",
  FAQ: "/faq",
  MCP: "/mcp",
  CLI: "/cli",
  DASHBOARD: "/dashboard",
  DASHBOARD_PRODUCTS: "/dashboard/products",
  DASHBOARD_PRODUCT_EDIT: (slug: string) =>
    `/dashboard/products/${encodeURIComponent(slug)}/edit`,
  DASHBOARD_PRODUCT_ANALYTICS: (slug: string) =>
    `/dashboard/products/${encodeURIComponent(slug)}/analytics`,
  DASHBOARD_TOOLS: "/dashboard/tools",
  DASHBOARD_TOOL_EDIT: (slug: string) =>
    `/dashboard/tools/${encodeURIComponent(slug)}/edit`,
  DASHBOARD_TOOL_ANALYTICS: (slug: string) =>
    `/dashboard/tools/${encodeURIComponent(slug)}/analytics`,
  DASHBOARD_ANALYTICS: "/dashboard/analytics",
  DASHBOARD_PROFILE: "/dashboard/profile",
  MAKERS: "/makers",
  MAKER: (username: string) => `/makers/${username}`,
  MAKER_PATTERN: "/makers/[username]",
  CHECKOUT_SUCCESS: "/",
  CHECKOUT_CANCEL: "/pricing",
  CRON_ROLLOVER: "/api/cron/rollover",
  CRON_BADGE_CHECK: "/api/cron/badge-check",
  CRON_DIRECTORY_CHECK: "/api/cron/directory-check",
  INDEXNOW_KEY: "/indexnow-key.txt",
  FEED: "/feed.xml",
  SITEMAP: "/sitemap.xml",
  LLMS_TXT: "/llms.txt",
  LLMS_FULL_TXT: "/llms-full.txt",
  AI_SNAPSHOT: "/api/ai",
  MARKDOWN_CATALOG: "/api/md/catalog",
  MARKDOWN_HOME: "/api/md/home",
  HOME_MARKDOWN_ALIAS: "/index.md",
} as const
