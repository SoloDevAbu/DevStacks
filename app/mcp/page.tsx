import type { Metadata } from "next"
import Link from "next/link"
import { SITE_CONFIG } from "@/constants/site"
import { buildSocialMetadata } from "@/utils/seo"
import { AI_PROMPTS } from "@/lib/prompts"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { PageHeader } from "@/components/shared/page-header"
import { PageSection } from "@/components/shared/page-section"
import { ROUTES } from "@/constants/routes"
import {
  categoryCountRow,
  freeToolCodeBlock,
  inlineCode,
  inlineTextLink,
  pageHeaderMeta,
  pageRow,
  pageRowText,
  smallTextLink,
} from "@/utils/styles"

const PAGE_TITLE = "MCP Server Documentation"
const PAGE_DESCRIPTION = `Connect AI agents and LLMs (Cursor, Claude, Windsurf) to ${SITE_CONFIG.name} via Model Context Protocol tools.`
const PAGE_URL = `${SITE_CONFIG.url}/mcp`

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: {
    canonical: PAGE_URL,
  },
  ...buildSocialMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
  }),
}

const TOOLS = [
  {
    name: "search_tools",
    desc: "Search developer infrastructure tools by keyword or category. Returns tool name, tagline, website, and verified build counts.",
    args: "query (string, required), limit (number, optional)",
  },
  {
    name: "search_products",
    desc: "Search developer-built applications. Inspect what tools products are 'Built With'.",
    args: "query (string, required), limit (number, optional)",
  },
  {
    name: "get_tool",
    desc: "Fetch detailed metadata and verified build count for a single developer tool.",
    args: "slug (string, required)",
  },
  {
    name: "get_product",
    desc: "Fetch specifications, problem, solution, unique value, and verified tech stack for a product.",
    args: "slug (string, required)",
  },
  {
    name: "get_leaderboard",
    desc: "Fetch top community-upvoted developer tools or trending products.",
    args: "type ('tools' | 'products'), limit (number, optional)",
  },
  {
    name: "get_maker_profile",
    desc: "Fetch developer bio, location, maker FAQs, and submitted tools and products by username.",
    args: "username (string, required)",
  },
  {
    name: "get_daily_launches",
    desc: "Fetch developer tools and products launching today, ranked by community votes.",
    args: "limit (number, optional, default 20)",
  },
  {
    name: "get_weekly_launches",
    desc: "Fetch developer tools and products launched this week, ranked by community votes.",
    args: "limit (number, optional, default 20)",
  },
]

const RELATED_ENDPOINTS = [
  { label: "Server card JSON", href: "/.well-known/mcp/server-card.json" },
  { label: "mcp.json manifest", href: "/.well-known/mcp.json" },
  { label: "OpenAPI 3.1", href: "/openapi.json" },
  { label: "Public REST /v1", href: "/v1" },
]

const CURSOR_CONFIG = `{
  "mcpServers": {
    "launchnests": {
      "url": "${SITE_CONFIG.url}/api/mcp",
      "transport": "streamable-http"
    }
  }
}`

const CLAUDE_CONFIG = `{
  "mcpServers": {
    "launchnests": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-fetch", "${SITE_CONFIG.url}/api/mcp"]
    }
  }
}`

const McpPage = () => (
  <div className="flex min-h-full flex-col bg-white">
    <PageBreadcrumb
      items={[{ name: "Home", href: ROUTES.HOME }, { name: "MCP Server" }]}
    />
    <PageHeader
      heading={`${SITE_CONFIG.name} MCP Server`}
      description="Public, read-only Model Context Protocol server exposing real-time developer tools, tech stacks, and community upvotes to AI coding assistants and agents."
      aiPrompt={AI_PROMPTS.mcp}
      askAiLabel="ASK AI ABOUT LAUNCHNESTS MCP"
      metrics={
        <div className={pageHeaderMeta}>
          <span>
            Transport: <code className={inlineCode}>Streamable HTTP</code>
          </span>
          <span>
            Endpoint: <code className={inlineCode}>POST /api/mcp</code>
          </span>
          <Link href="/mcp.md" className={inlineTextLink}>
            View as Markdown
          </Link>
        </div>
      }
    />

    <PageSection
      title="Connect with Cursor"
      description={
        <>
          Add this to your project or user{" "}
          <code className={inlineCode}>~/.cursor/mcp.json</code>.
        </>
      }
    >
      <pre className={freeToolCodeBlock}>{CURSOR_CONFIG}</pre>
    </PageSection>

    <PageSection
      title="Connect with Claude Code or Claude Desktop"
      description={
        <>
          Add this to your{" "}
          <code className={inlineCode}>claude_desktop_config.json</code>.
        </>
      }
    >
      <pre className={freeToolCodeBlock}>{CLAUDE_CONFIG}</pre>
    </PageSection>

    <PageSection
      title="Available tools"
      description="Your assistant can call these once it is connected."
      flush
    >
      <ul>
        {TOOLS.map(({ name, desc, args }) => (
          <li key={name} className={pageRow}>
            <code className="font-mono text-xs font-bold text-slate-900">
              {name}
            </code>
            <p className={pageRowText}>{desc}</p>
            <p className={pageRowText}>
              <span className="font-semibold text-slate-900">Arguments:</span>{" "}
              <span className="font-mono">{args}</span>
            </p>
          </li>
        ))}
      </ul>
    </PageSection>

    <PageSection title="Related endpoints">
      <ul className={categoryCountRow}>
        {RELATED_ENDPOINTS.map(({ label, href }) => (
          <li key={href}>
            <Link href={href} className={smallTextLink}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </PageSection>
  </div>
)

export default McpPage
