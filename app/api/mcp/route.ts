import { NextRequest, NextResponse } from "next/server"
import { SITE_CONFIG } from "@/constants/site"
import { getTools } from "@/db/queries/tools/list"
import { resolveLaunchedTool } from "@/lib/tools/resolve-tool"
import { getProducts } from "@/db/queries/products/list"
import { resolveLaunchedProduct } from "@/lib/products/resolve-product"
import { getMakerProfile } from "@/db/queries/users/get-profile"
import { getTrending } from "@/lib/rankings/trending"
import { getTodaysLaunches } from "@/lib/launches/todays-launches"
import { getWeeklyLaunches } from "@/lib/launches/weekly-launches"
import {
  getPublicUpcomingItemBySlug,
  getPublicUpcomingSchedule,
} from "@/lib/launches/upcoming-api"
import { getCurrentWeek } from "@/utils/iso-weeks"
import { enforceIpRateLimit } from "@/lib/rate-limit-db"

export const revalidate = 0

const MCP_TOOLS = [
  {
    name: "search_tools",
    description: `Search ${SITE_CONFIG.name}'s developer tools directory by keyword or category. Returns a list of tools with tagline, verified build counts, and canonical URLs.`,
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search query" },
        limit: { type: "integer", default: 10, minimum: 1, maximum: 25 },
      },
      required: ["query"],
    },
  },
  {
    name: "search_products",
    description: `Search developer-built applications cataloged on ${SITE_CONFIG.name}. Returns products with declared 'Built With' tech stacks and community likes.`,
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search query" },
        limit: { type: "integer", default: 10, minimum: 1, maximum: 25 },
      },
      required: ["query"],
    },
  },
  {
    name: "get_tool",
    description: `Fetch detailed specifications, pricing, and verified builds for a single developer tool by slug.`,
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Tool slug, e.g. 'supabase'" },
      },
      required: ["slug"],
    },
  },
  {
    name: "get_product",
    description: `Fetch detailed problem, solution, unique value, and verified tech stack for a product by slug.`,
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Product slug" },
      },
      required: ["slug"],
    },
  },
  {
    name: "get_leaderboard",
    description: `Fetch top ranked developer tools or trending products on ${SITE_CONFIG.name}.`,
    inputSchema: {
      type: "object",
      properties: {
        type: { type: "string", enum: ["tools", "products"], default: "tools" },
        limit: { type: "integer", default: 20, minimum: 1, maximum: 50 },
      },
    },
  },
  {
    name: "get_maker_profile",
    description: `Fetch public maker and developer profile on ${SITE_CONFIG.name}, including bio, location, maker FAQs, submitted tools, and products.`,
    inputSchema: {
      type: "object",
      properties: {
        username: {
          type: "string",
          description: "Maker username, e.g. 'alice'",
        },
      },
      required: ["username"],
    },
  },
  {
    name: "get_daily_launches",
    description: `Fetch developer tools and products launching today on ${SITE_CONFIG.name}, ranked by community upvotes.`,
    inputSchema: {
      type: "object",
      properties: {
        limit: { type: "integer", default: 20, minimum: 1, maximum: 50 },
      },
    },
  },
  {
    name: "get_weekly_launches",
    description: `Fetch developer tools and products launched during the current week on ${SITE_CONFIG.name}, ranked by community votes.`,
    inputSchema: {
      type: "object",
      properties: {
        limit: { type: "integer", default: 20, minimum: 1, maximum: 50 },
      },
    },
  },
  {
    name: "get_upcoming_launches",
    description: `Fetch approved upcoming launches and weekly free-slot availability for future weeks on ${SITE_CONFIG.name} (view-only, strictly separated from launched items).`,
    inputSchema: {
      type: "object",
      properties: {
        year: { type: "integer", description: "Optional ISO year filter" },
        week: {
          type: "integer",
          minimum: 1,
          maximum: 53,
          description: "Optional ISO week filter",
        },
      },
    },
  },
  {
    name: "get_upcoming_item",
    description: `Fetch view-only details for a single approved upcoming launch (product or tool) scheduled for a future week by slug.`,
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Upcoming product or tool slug" },
      },
      required: ["slug"],
    },
  },
]

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Requested-With",
}

export const OPTIONS = () => {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  })
}

const sendJsonRpc = (data: unknown, status = 200) => {
  return NextResponse.json(data, {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
    },
  })
}

export const GET = () => {
  const discovery = {
    name: `${SITE_CONFIG.name} MCP`,
    transport: "streamable-http",
    usage:
      "POST JSON-RPC 2.0 messages to this endpoint (/api/mcp). GET is discovery only.",
    endpoint: `${SITE_CONFIG.url}/api/mcp`,
    alias: `${SITE_CONFIG.url}/mcp`,
    documentation: `${SITE_CONFIG.url}/mcp.md`,
    htmlDocs: `${SITE_CONFIG.url}/mcp`,
    serverCard: `${SITE_CONFIG.url}/.well-known/mcp/server-card.json`,
    mcpJson: `${SITE_CONFIG.url}/.well-known/mcp.json`,
    aiSnapshot: `${SITE_CONFIG.url}/api/ai`,
    tools: MCP_TOOLS.map((t) => t.name),
  }

  return NextResponse.json(discovery, {
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  })
}

interface JsonRpcRequest {
  jsonrpc?: string
  id?: string | number | null
  method?: string
  params?: Record<string, unknown>
}

export const POST = async (request: NextRequest) => {
  const limited = await enforceIpRateLimit(request, {
    scope: "mcp",
    limit: 60,
    windowMs: 60_000,
  })
  if (limited) return limited

  let body: JsonRpcRequest
  try {
    body = await request.json()
  } catch {
    return sendJsonRpc(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error" },
      },
      400
    )
  }

  const { id = null, method, params = {} } = body

  if (method === "initialize") {
    return sendJsonRpc({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: {
          tools: { listChanged: false },
        },
        serverInfo: {
          name: "launchnests",
          version: "1.0.0",
        },
      },
    })
  }

  if (method === "ping") {
    return sendJsonRpc({ jsonrpc: "2.0", id, result: {} })
  }

  if (method === "tools/list") {
    return sendJsonRpc({
      jsonrpc: "2.0",
      id,
      result: {
        tools: MCP_TOOLS,
      },
    })
  }

  if (method === "tools/call") {
    const toolName = (params as { name?: string }).name
    const toolArgs =
      (params as { arguments?: Record<string, unknown> }).arguments ?? {}

    try {
      if (toolName === "search_tools") {
        const query = String(toolArgs.query ?? "")
        const limit = Number(toolArgs.limit ?? 10)
        const results = await getTools({ q: query, limit })
        return sendJsonRpc({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(results) }],
          },
        })
      }

      if (toolName === "search_products") {
        const query = String(toolArgs.query ?? "")
        const limit = Number(toolArgs.limit ?? 10)
        const results = await getProducts({ q: query, limit })
        return sendJsonRpc({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(results) }],
          },
        })
      }

      if (toolName === "get_tool") {
        const slug = String(toolArgs.slug ?? "")
        const tool = await resolveLaunchedTool(slug)
        return sendJsonRpc({
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(tool ?? { error: "Tool not found" }),
              },
            ],
          },
        })
      }

      if (toolName === "get_product") {
        const slug = String(toolArgs.slug ?? "")
        const product = await resolveLaunchedProduct(slug)
        return sendJsonRpc({
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(product ?? { error: "Product not found" }),
              },
            ],
          },
        })
      }

      if (toolName === "get_leaderboard") {
        const type = String(toolArgs.type ?? "tools")
        const limit = Number(toolArgs.limit ?? 20)
        const items =
          type === "products"
            ? await getTrending(limit)
            : await getTools({ sortBy: "builds", limit })

        return sendJsonRpc({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(items) }],
          },
        })
      }

      if (toolName === "get_maker_profile") {
        const username = String(toolArgs.username ?? "")
        const maker = await getMakerProfile(username)
        return sendJsonRpc({
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(maker ?? { error: "Maker not found" }),
              },
            ],
          },
        })
      }

      if (toolName === "get_daily_launches") {
        const limit = Number(toolArgs.limit ?? 20)
        const launches = await getTodaysLaunches({ limit })
        return sendJsonRpc({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(launches) }],
          },
        })
      }

      if (toolName === "get_weekly_launches") {
        const limit = Number(toolArgs.limit ?? 20)
        const { year, week } = getCurrentWeek()
        const launches = await getWeeklyLaunches({ year, week, limit })
        return sendJsonRpc({
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(launches) }],
          },
        })
      }

      if (toolName === "get_upcoming_launches") {
        const year =
          toolArgs.year !== undefined ? Number(toolArgs.year) : undefined
        const week =
          toolArgs.week !== undefined ? Number(toolArgs.week) : undefined
        const schedule = await getPublicUpcomingSchedule(
          year !== undefined && week !== undefined ? { year, week } : {}
        )
        return sendJsonRpc({
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  schedule ?? { error: "Requested week is not upcoming" }
                ),
              },
            ],
          },
        })
      }

      if (toolName === "get_upcoming_item") {
        const slug = String(toolArgs.slug ?? "")
        const item = await getPublicUpcomingItemBySlug(slug)
        return sendJsonRpc({
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  item ?? { error: "Upcoming launch not found" }
                ),
              },
            ],
          },
        })
      }

      return sendJsonRpc({
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Tool '${toolName}' not found` },
      })
    } catch (err) {
      return sendJsonRpc({
        jsonrpc: "2.0",
        id,
        error: {
          code: -32000,
          message: err instanceof Error ? err.message : "Execution error",
        },
      })
    }
  }

  return sendJsonRpc({
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method '${method}' not found` },
  })
}
