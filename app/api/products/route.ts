import { type NextRequest, NextResponse, after } from "next/server"
import { auth } from "@/lib/auth"
import { getProducts } from "@/db/queries/products/list"
import { createProduct } from "@/db/queries/products/create"
import type { NewProduct } from "@/db/schema"
import { submitProductLaunchSchema } from "@/lib/validation/product"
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
  limit: z.coerce.number().int().min(1).max(50).default(20),
  sortBy: z
    .enum(["likes", "upvotes", "recent", "views"])
    .default("likes")
    .transform((val) => (val === "upvotes" ? "likes" : val)),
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

    const products = await getProducts({
      ...parsed.data,
      promotedFirst: usesPaidPlacement(parsed.data),
    })
    return NextResponse.json({ data: products ?? [] }, { status: 200 })
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 }
    )
  }
}

export const POST = async (req: NextRequest) => {
  try {
    const limited = await enforceIpRateLimit(req, {
      scope: "products-create",
      limit: 10,
      windowMs: 60_000,
    })
    if (limited) return limited

    const session = await auth.api.getSession({
      headers: req.headers,
    })

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in to list a product." },
        { status: 401 }
      )
    }

    const body = await req.json()
    const parsed = submitProductLaunchSchema.safeParse({
      ...body,
      submitterId: session.user.id,
    })

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 422 }
      )
    }

    const { tags, builtWithTools, checkoutPending, ...rest } = parsed.data
    const product = await createProduct({
      ...rest,
      requireExplicitSlot: true,
      fallbackToOpenWeek: checkoutPending === true,
      submitterId: session.user.id,
      submitterEmail: session.user.email,
      tags: Array.isArray(tags) ? tags : [],
      platforms: (rest.platforms ?? []) as NewProduct["platforms"],
      builtWithTools: Array.isArray(builtWithTools)
        ? builtWithTools
        : undefined,
    })

    revalidateUpcoming()

    if (product && !checkoutPending) {
      after(async () =>
        sendSubmissionReceivedEmail({
          to: session.user.email,
          listing: { ...product, itemType: "product" },
          soonerWeek: await findSoonerOffer(product),
        })
      )
    }

    return NextResponse.json({ data: product }, { status: 201 })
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
    console.error("Failed to create product error:", err)
    const message = err instanceof Error ? err.message : "Unknown error"
    if (message.includes("unique")) {
      return NextResponse.json(
        { error: "A product with this name already exists" },
        { status: 409 }
      )
    }
    if (message.includes("full") || message.includes("slots")) {
      return NextResponse.json({ error: message }, { status: 409 })
    }
    return NextResponse.json(
      { error: `Failed to create product: ${message}` },
      { status: 500 }
    )
  }
}
