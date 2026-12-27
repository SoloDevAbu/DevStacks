import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { ITEM_KIND } from "@/constants/items"
import { SEARCH_QUERY_MAX_LENGTH } from "@/constants/search"
import { searchListings } from "@/db/queries/search/listings"

const querySchema = z.object({
  q: z.string().trim().min(1).max(SEARCH_QUERY_MAX_LENGTH),
})

export const GET = async (req: NextRequest) => {
  const parsed = querySchema.safeParse(
    Object.fromEntries(req.nextUrl.searchParams)
  )
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid search" }, { status: 400 })
  }

  try {
    const { q } = parsed.data
    const [tools, products] = await Promise.all([
      searchListings(ITEM_KIND.TOOL, q),
      searchListings(ITEM_KIND.PRODUCT, q),
    ])
    return NextResponse.json({ data: { tools, products } })
  } catch (error) {
    console.error("[search] failed", error)
    return NextResponse.json({ error: "Search failed" }, { status: 500 })
  }
}
