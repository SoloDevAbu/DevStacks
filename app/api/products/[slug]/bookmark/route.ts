import { type NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { toggleProductBookmark } from "@/db/queries/products/toggle-bookmark"
import { getProductLaunchTargetBySlug } from "@/db/queries/products/get"
import { getViewOnlyGuardError } from "@/lib/catalog/launch-guard"

export const POST = async (
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) => {
  try {
    const session = await auth.api.getSession({
      headers: req.headers,
    })

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { slug } = await params
    const product = await getProductLaunchTargetBySlug(slug)
    const guardError = getViewOnlyGuardError(product, "Product")
    if (guardError) return guardError

    const result = await toggleProductBookmark(product!.id, session.user.id)
    return NextResponse.json({ data: result }, { status: 200 })
  } catch {
    return NextResponse.json(
      { error: "Failed to toggle bookmark" },
      { status: 500 }
    )
  }
}
