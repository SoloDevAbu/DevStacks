import { type NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { getRewardState } from "@/db/queries/rewards/state"

export const GET = async (req: NextRequest) => {
  try {
    const session = await auth.api.getSession({ headers: req.headers })
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json({ data: await getRewardState(session.user.id) })
  } catch (error) {
    console.error("Failed to read rewards:", error)
    return NextResponse.json(
      { error: "Failed to read your rewards" },
      { status: 500 }
    )
  }
}
