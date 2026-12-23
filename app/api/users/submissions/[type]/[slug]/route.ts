import { type NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { getListingPremiumFields } from "@/db/queries/users/get-listing-premium-fields"

export const GET = async (
  req: NextRequest,
  { params }: { params: Promise<{ type: string; slug: string }> }
) => {
  try {
    const session = await auth.api.getSession({ headers: req.headers })
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { type, slug } = await params
    if (type !== "tool" && type !== "product") {
      return NextResponse.json({ error: "Invalid type" }, { status: 400 })
    }

    const fields = await getListingPremiumFields(type, slug, session.user.id)
    if (!fields) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 })
    }
    return NextResponse.json({ data: fields })
  } catch (error) {
    console.error("Failed to fetch listing fields:", error)
    return NextResponse.json(
      { error: "Failed to fetch listing fields" },
      { status: 500 }
    )
  }
}
