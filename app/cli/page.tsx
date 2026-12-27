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
  freeToolCodeBlock,
  inlineCode,
  inlineTextLink,
  pageHeaderMeta,
  pageRow,
  pageRowText,
} from "@/utils/styles"

const PAGE_TITLE = "Public REST API & cURL Reference"
const PAGE_DESCRIPTION = `Official ${SITE_CONFIG.name} OpenAPI 3.1 REST API documentation and cURL reference for querying developer tools and tech stacks.`
const PAGE_URL = `${SITE_CONFIG.url}/cli`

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

const ENDPOINTS = [
  {
    method: "GET",
    path: "/v1",
    desc: "Public API index and link directory",
  },
  {
    method: "GET",
    path: "/v1/tools",
    desc: "Paginated developer tools. Supports ?q=, ?category=, ?pricing=, ?sort=",
  },
  {
    method: "GET",
    path: "/v1/tools/{slug}",
    desc: "Full tool details, website, category, and verified build counts",
  },
  {
    method: "GET",
    path: "/v1/products",
    desc: "Paginated developer products. Supports ?q=, ?category=, ?pricing=, ?sort=",
  },
  {
    method: "GET",
    path: "/v1/products/{slug}",
    desc: "Product details, problem, solution, unique value, and 'Built With' tech stack",
  },
  {
    method: "GET",
    path: "/v1/search?q={query}",
    desc: "Unified search across tools and products",
  },
  {
    method: "GET",
    path: "/v1/leaderboard",
    desc: "Community rankings for top tools and products",
  },
]

const QUICKSTART = `# Search developer tools and products
curl -sS "${SITE_CONFIG.url}/v1/search?q=vector+database"

# Fetch top community upvoted tools & products
curl -sS "${SITE_CONFIG.url}/v1/leaderboard?limit=10"

# Inspect tool details and verified build counts
curl -sS "${SITE_CONFIG.url}/v1/tools/supabase"`

const EXAMPLES = `# 1. Search for auth tools
curl -sS "${SITE_CONFIG.url}/v1/search?q=auth"

# 2. Get tool details
curl -sS "${SITE_CONFIG.url}/v1/tools/supabase"

# 3. Request markdown representation via content negotiation
curl -sS -H "Accept: text/markdown" "${SITE_CONFIG.url}/tools/supabase"`

const CliPage = () => (
  <div className="flex min-h-full flex-col bg-white">
    <PageBreadcrumb
      items={[{ name: "Home", href: ROUTES.HOME }, { name: "REST API" }]}
    />
    <PageHeader
      heading={PAGE_TITLE}
      description="Query the live catalog of developer tools, products, and tech stacks directly from your terminal, scripts, or AI agent pipelines. No API key required for reads."
      aiPrompt={AI_PROMPTS.cli}
      askAiLabel="ASK AI ABOUT REST API & cURL"
      metrics={
        <div className={pageHeaderMeta}>
          <span>
            Contract:{" "}
            <Link href="/openapi.json" className={inlineTextLink}>
              openapi.json
            </Link>{" "}
            (OpenAPI 3.1)
          </span>
          <span>
            Base path: <code className={inlineCode}>/v1</code>
          </span>
          <Link href="/cli.md" className={inlineTextLink}>
            View as Markdown
          </Link>
        </div>
      }
    />

    <PageSection
      title="Terminal quickstart"
      description="Query the directory with standard cURL commands."
    >
      <pre className={freeToolCodeBlock}>{QUICKSTART}</pre>
    </PageSection>

    <PageSection
      title="Public REST endpoints"
      description="Every endpoint is read-only and lives under /v1."
      flush
    >
      <ul>
        {ENDPOINTS.map(({ method, path, desc }) => (
          <li key={path} className={pageRow}>
            <code className="font-mono text-xs font-bold text-slate-900">
              <span className="text-emerald-700">{method}</span> {path}
            </code>
            <p className={pageRowText}>{desc}</p>
          </li>
        ))}
      </ul>
    </PageSection>

    <PageSection title="More cURL examples">
      <pre className={freeToolCodeBlock}>{EXAMPLES}</pre>
    </PageSection>
  </div>
)

export default CliPage
