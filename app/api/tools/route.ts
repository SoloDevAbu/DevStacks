import { type NextRequest, NextResponse, after } from "next/server"
import { auth } from "@/lib/auth"
import { getTools } from "@/db/queries/tools/list"
import { createTool } from "@/db/queries/tools/create"
import type { NewTool } from "@/db/schema"
import { submitToolLaunchSchema } from "@/lib/validation/tool"
import { LaunchSlotError } from "@/db/queries/launches/book"
import { findSoonerOffer } from "@/db/queries/launches/sooner-offers"
import { DuplicateListingUrlError } from "@/db/queries/listings/check-url"
import { sendSubmissionReceivedEmail } from "@/lib/email/submission"
import { enforceIpRateLimit } from "@/lib/rate-limit-db"
import { usesPaidPlacement } from "@/lib/rankings/placement"
import { revalidateUpcoming } from "@/lib/cache/revalidate"
import { z } from "zod"

const PRICING_OPTIONS = ["Free", "Freemium", "Paid", "Open Source"] as const

const listQuerySchema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  tag: z.string().optional(),
  platform: z.string().optional(),
  pricing: z
    .string()
    .optional()
    .transform((val) => {
      if (!val || val.toLowerCase() === "all") return undefined
      const match = PRICING_OPTIONS.find(
        (p) => p.toLowerCase() === val.toLowerCase()
      )
      return match
    }),
  tier: z.enum(["free", "premium", "premium+"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(["upvotes", "builds", "recent", "views"]).default("upvotes"),
})

export const GET = async (req: NextRequest) => {
  try {
    const params = Object.fromEntries(req.nextUrl.searchParams)
    const parsed = listQuerySchema.safeParse(params)

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid query parameters", details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const tools = await getTools({
      ...parsed.data,
      promotedFirst: usesPaidPlacement(parsed.data),
    })
    return NextResponse.json({ data: tools ?? [] }, { status: 200 })
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch tools" },
      { status: 500 }
    )
  }
}

export const POST = async (req: NextRequest) => {
  try {
    const limited = await enforceIpRateLimit(req, {
      scope: "tools-create",
      limit: 10,
      windowMs: 60_000,
    })
    if (limited) return limited

    const session = await auth.api.getSession({ headers: req.headers })

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in to submit a tool." },
        { status: 401 }
      )
    }

    const body = await req.json()
    const parsed = submitToolLaunchSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 422 }
      )
    }

    const { checkoutPending, ...data } = parsed.data
    const tool = await createTool({
      ...data,
      requireExplicitSlot: true,
      fallbackToOpenWeek: checkoutPending === true,
      submitterId: session.user.id,
      submitterEmail: session.user.email,
      tags: data.tags ?? [],
      platforms: (data.platforms ?? []) as NewTool["platforms"],
    })

    revalidateUpcoming()

    if (tool && !checkoutPending) {
      after(async () =>
        sendSubmissionReceivedEmail({
          to: session.user.email,
          listing: { ...tool, itemType: "tool" },
          soonerWeek: await findSoonerOffer(tool),
        })
      )
    }

    return NextResponse.json({ data: tool }, { status: 201 })
  } catch (err: unknown) {
    if (err instanceof LaunchSlotError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    if (err instanceof DuplicateListingUrlError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          existingListing: err.existingListing,
        },
        { status: 409 }
      )
    }
    console.error("Failed to create tool error:", err)
    const message = err instanceof Error ? err.message : "Unknown error"
    if (message.includes("unique")) {
      return NextResponse.json(
        { error: "A tool with this name already exists" },
        { status: 409 }
      )
    }
    if (message.includes("full") || message.includes("slots")) {
      return NextResponse.json({ error: message }, { status: 409 })
    }
    return NextResponse.json(
      { error: `Failed to create tool: ${message}` },
      { status: 500 }
    )
  }
}
