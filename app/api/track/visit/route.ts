import { type NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { db } from "@/db"
import { externalLinkVisits, products, tools } from "@/db/schema"
import { eq } from "drizzle-orm"
import { z } from "zod"
import { hasLaunched, isApprovedListing } from "@/lib/catalog/visibility"
import { enforceIpRateLimit } from "@/lib/rate-limit-db"
import { safeHttpHref } from "@/utils/urls"

const trackVisitSchema = z.object({
  itemType: z.enum(["product", "tool"]),
  id: z.string().uuid(),
  targetUrl: z
    .string()
    .trim()
    .max(2048)
    .refine((val) => safeHttpHref(val) !== null && /^https?:\/\//i.test(val), {
      message: "Invalid HTTP/HTTPS target URL",
    }),
})

export const POST = async (req: NextRequest) => {
  try {
    const limited = await enforceIpRateLimit(req, {
      scope: "track-visit",
      limit: 30,
      windowMs: 60_000,
    })
    if (limited) return limited

    const session = await auth.api.getSession({
      headers: req.headers,
    })

    const body = await req.json()
    const parsed = trackVisitSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid tracking payload" },
        { status: 400 }
      )
    }

    const { itemType, id, targetUrl } = parsed.data
    const table = itemType === "product" ? products : tools
    const [listing] = await db
      .select({
        id: table.id,
        status: table.status,
        isDeleted: table.isDeleted,
        launchYear: table.launchYear,
        launchWeek: table.launchWeek,
      })
      .from(table)
      .where(eq(table.id, id))
      .limit(1)

    if (!listing || !isApprovedListing(listing)) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 })
    }

    if (!hasLaunched(listing)) {
      return NextResponse.json(
        { error: "External visit tracking is disabled for upcoming launches." },
        { status: 403 }
      )
    }

    const userId = session?.user?.id || null
    const userAgent = req.headers.get("user-agent") || undefined

    await db.insert(externalLinkVisits).values({
      itemType,
      productId: itemType === "product" ? id : null,
      toolId: itemType === "tool" ? id : null,
      userId,
      targetUrl,
      userAgent,
    })

    return NextResponse.json({ success: true }, { status: 200 })
  } catch (error) {
    console.error("Failed to track external visit:", error)
    return NextResponse.json({ error: "Tracking failed" }, { status: 500 })
  }
}
