const PRODUCTION_DOMAIN = "www.launchnests.com"
const PRODUCTION_URL = `https://${PRODUCTION_DOMAIN}`

const getSiteUrl = (): string => {
  let envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (envUrl) {
    envUrl = envUrl.replace(/\/+$/, "")
    if (envUrl.includes("launchnests.com")) {
      return PRODUCTION_URL
    }
    if (envUrl.startsWith("http://") && !envUrl.includes("localhost")) {
      envUrl = envUrl.replace(/^http:\/\//, "https://")
    }
    return envUrl
  }
  return process.env.NODE_ENV === "production"
    ? PRODUCTION_URL
    : "http://localhost:3000"
}

const siteUrl = getSiteUrl()

// False for local and preview builds, which must not report to live analytics or search engines.
export const IS_PRODUCTION_SITE = siteUrl === PRODUCTION_URL

export const SITE_CONFIG = {
  name: "LaunchNests",
  shortName: "LaunchNests",
  // Spellings people type into search and AI assistants, so all resolve to the same entity.
  alternateNames: [
    "Launch Nests",
    "launchnests",
    "Launchnests",
    "LAUNCHNESTS",
    "LaunchNest",
    "Launch Nest",
    "launchnests.com",
    "LaunchNests Directory",
    "LaunchNests Ecosystem",
    "LaunchNests Platform",
  ],
  tagline: "Launch & Discover Products for AI & Search Engines",
  description:
    "Launch, rank, and discover developer tools and products built for search engines and AI search. Explore community upvotes, tech stacks, permanent backlinks, and AI indexing across ChatGPT, Claude, and Google.",
  url: siteUrl,
  domain: PRODUCTION_DOMAIN,
  ogImage: "/og-image.png",
  ogImageUrl: `${siteUrl}/og-image.png`,
  logoUrl: `${siteUrl}/icon.png`,
  logoSize: 512,
  supportEmail: "support@launchnests.com",
  creator: "Abu Bakkar Siddique",
  publisher: "LaunchNests",
  keywords: [
    "developer tools",
    "devtools directory",
    "API discovery",
    "software products",
    "developer infrastructure",
    "SaaS tools",
    "open source developer tools",
    "tech stack showcase",
    "built with developer tools",
    "trending dev tools",
    "what is LaunchNests",
    "tech stack database",
    "developer ecosystem",
    "indie hacker tools",
    "best dev tools",
    "developer APIs and SDKs",
    "developer software directory",
    "product tech stacks",
    "search by AI",
    "AI search engine",
    "AI product discovery",
    "GEO generative engine optimization",
    "AEO answer engine optimization",
    "LLM search discovery",
    "ChatGPT tool search",
    "Claude product search",
    "Perplexity AI tools",
    "search engine indexing",
  ],
  socials: {
    x: "https://x.com/AbuBakkar2502",
    linkedin: "https://www.linkedin.com/in/abu-bakkar-siddique-546112205/",
  },
  themeColor: "#0f172a",
} as const

export const X_SHARE_URL = "https://x.com/intent/post"

export const CREATOR_SOCIALS = {
  name: "Abu Bakkar Siddique",
  x: "https://x.com/AbuBakkar2502",
  linkedin: "https://www.linkedin.com/in/abu-bakkar-siddique-546112205/",
} as const
