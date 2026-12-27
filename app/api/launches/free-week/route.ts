import { type NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { LaunchSlotError } from "@/db/queries/launches/book"
import { bookFreeWeek } from "@/db/queries/launches/free-week"
import { revalidateUpcoming } from "@/lib/cache/revalidate"
import { enforceIpRateLimit } from "@/lib/rate-limit-db"
import { bookFreeWeekSchema } from "@/lib/validation/launch"

export const POST = async (req: NextRequest) => {
  try {
    const limited = await enforceIpRateLimit(req, {
      scope: "launches-free-week",
      limit: 10,
      windowMs: 60_000,
    })
    if (limited) return limited

    const session = await auth.api.getSession({ headers: req.headers })
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const parsed = bookFreeWeekSchema.safeParse(
      await req.json().catch(() => null)
    )
    if (!parsed.success) {
      return NextResponse.json({ error: "Validation failed" }, { status: 422 })
    }

    await bookFreeWeek({ ...parsed.data, userId: session.user.id })
    revalidateUpcoming()
    return NextResponse.json({ data: { booked: true } })
  } catch (error) {
    if (error instanceof LaunchSlotError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      )
    }
    console.error("Failed to book a free week:", error)
    return NextResponse.json(
      { error: "Failed to book a free week" },
      { status: 500 }
    )
  }
}
