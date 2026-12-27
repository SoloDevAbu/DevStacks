import { getAllComparisons } from "@/constants/comparisons"
import { GUIDE_SLUGS } from "@/constants/guides/slugs"
import { ROUTES } from "@/constants/routes"

// Kept apart from navigation.ts, which the client sidebar imports: this list pulls in the copy of
// every comparison, so only server components should import it.
export type FooterColumn = {
  heading: string
  links: ReadonlyArray<{ label: string; href: string }>
}

export const FOOTER_COLUMNS: readonly FooterColumn[] = [
  {
    heading: "Discover",
    links: [
      { label: "This Week's Launches", href: ROUTES.HOME },
      { label: "Upcoming Launches", href: ROUTES.UPCOMING },
      { label: "Trending", href: ROUTES.TRENDING },
      { label: "Products", href: ROUTES.PRODUCTS },
      { label: "Tools", href: ROUTES.TOOLS },
      { label: "All Categories", href: ROUTES.CATEGORIES },
      { label: "Product Categories", href: ROUTES.PRODUCT_CATEGORIES },
      { label: "Tool Categories", href: ROUTES.TOOL_CATEGORIES },
      {
        label: "Building Blocks",
        href: ROUTES.DISCOVER_POPULAR_BUILDING_BLOCKS,
      },
      { label: "Makers", href: ROUTES.MAKERS },
    ],
  },
  {
    heading: "Launch",
    links: [
      { label: "Launch Your Product", href: ROUTES.SUBMIT_PRODUCT },
      { label: "Launch a Dev Tool", href: ROUTES.SUBMIT_TOOL },
      {
        label: "Product Launch Platform",
        href: ROUTES.PRODUCT_LAUNCH_PLATFORM,
      },
      { label: "SaaS Directory", href: ROUTES.SAAS_DIRECTORY },
      { label: "Pricing & Sponsorship", href: ROUTES.PRICING },
    ],
  },
  {
    heading: "Resources",
    links: [
      { label: "Launch Stories", href: ROUTES.BLOG },
      { label: "Launch & AI Visibility Guides", href: ROUTES.GUIDES },
      {
        label: "2026 Launch Data",
        href: ROUTES.GUIDE(GUIDE_SLUGS.LAUNCH_DATA),
      },
      {
        label: "Where to Launch Dev Tools",
        href: ROUTES.GUIDE_LAUNCH_DEVTOOLS,
      },
      { label: "Free SaaS Directories", href: ROUTES.GUIDE_SAAS_DIRECTORIES },
      { label: "AI Tool Directories", href: ROUTES.GUIDE_AI_DIRECTORIES },
      { label: "Launch Directory Database", href: ROUTES.DIRECTORIES },
      { label: "Dofollow Directories", href: ROUTES.DIRECTORIES_DOFOLLOW },
      {
        label: "Free Dofollow Directories",
        href: ROUTES.DIRECTORIES_FREE_DOFOLLOW,
      },
      { label: "Launch & SEO Glossary", href: ROUTES.GLOSSARY },
      { label: "Free SEO Tools", href: ROUTES.FREE_TOOLS },
      {
        label: "Product Hunt Alternatives",
        href: ROUTES.PRODUCTHUNT_ALTERNATIVES,
      },
      { label: "About", href: ROUTES.ABOUT },
      { label: "FAQ", href: ROUTES.FAQ },
    ],
  },
  {
    heading: "Compare",
    links: [
      { label: "Dev Tool Comparisons", href: ROUTES.COMPARE_HUB },
      { label: "Dev Tool Alternatives", href: ROUTES.ALTERNATIVES_HUB },
      ...getAllComparisons().map(({ name, routePath }) => ({
        label: name,
        href: routePath,
      })),
    ],
  },
  {
    heading: "For Agents",
    links: [
      { label: "llms.txt", href: ROUTES.LLMS_TXT },
      { label: "MCP Server", href: "/mcp" },
      { label: "Public REST API", href: "/cli" },
      { label: "Markdown Catalog", href: ROUTES.MARKDOWN_CATALOG },
    ],
  },
]
