import { type NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { getWaitingFreeLaunchDates } from "@/db/queries/launches/availability"
import { getFreeLaunchLimit } from "@/utils/launches/free-limit"

export const GET = async (req: NextRequest) => {
  try {
    const session = await auth.api.getSession({ headers: req.headers })
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const waiting = await getWaitingFreeLaunchDates(session.user.id)
    return NextResponse.json(
      { data: getFreeLaunchLimit(waiting) },
      { headers: { "Cache-Control": "private, no-store" } }
    )
  } catch (error) {
    console.error("Failed to read the free launch limit:", error)
    return NextResponse.json(
      { error: "Failed to read the free launch limit" },
      { status: 500 }
    )
  }
}
