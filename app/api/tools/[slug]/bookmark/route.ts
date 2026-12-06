import { type NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { toggleToolBookmark } from "@/db/queries/tools/toggle-bookmark"
import { getToolLaunchTargetBySlug } from "@/db/queries/tools/get"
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
    const tool = await getToolLaunchTargetBySlug(slug)
    const guardError = getViewOnlyGuardError(tool, "Tool")
    if (guardError) return guardError

    const result = await toggleToolBookmark(tool!.id, session.user.id)
    return NextResponse.json({ data: result }, { status: 200 })
  } catch {
    return NextResponse.json(
      { error: "Failed to toggle bookmark" },
      { status: 500 }
    )
  }
}
