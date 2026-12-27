import { type NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import {
  canAskFreeReason,
  saveFreeReason,
} from "@/db/queries/launches/free-reasons"
import { enforceIpRateLimit } from "@/lib/rate-limit-db"
import { freeReasonSchema } from "@/lib/validation/launch"

export const GET = async (req: NextRequest) => {
  try {
    const session = await auth.api.getSession({ headers: req.headers })
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    return NextResponse.json(
      { data: { canAsk: await canAskFreeReason(session.user.id) } },
      { headers: { "Cache-Control": "private, no-store" } }
    )
  } catch (error) {
    console.error("Failed to check the free launch question:", error)
    return NextResponse.json(
      { error: "Failed to check the free launch question" },
      { status: 500 }
    )
  }
}

export const POST = async (req: NextRequest) => {
  try {
    const limited = await enforceIpRateLimit(req, {
      scope: "launches-free-reason",
      limit: 10,
      windowMs: 60_000,
    })
    if (limited) return limited

    const session = await auth.api.getSession({ headers: req.headers })
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const parsed = freeReasonSchema.safeParse(
      await req.json().catch(() => null)
    )
    if (!parsed.success) {
      return NextResponse.json({ error: "Validation failed" }, { status: 422 })
    }

    await saveFreeReason(session.user.id, parsed.data)
    return NextResponse.json({ data: { saved: true } })
  } catch (error) {
    console.error("Failed to save a free launch reason:", error)
    return NextResponse.json(
      { error: "Failed to save your answer" },
      { status: 500 }
    )
  }
}
