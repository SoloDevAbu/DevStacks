import { type NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { LaunchSlotError } from "@/db/queries/launches/book"
import { changeLaunchWeek } from "@/db/queries/launches/change-week"
import { revalidateCatalog, revalidateUpcoming } from "@/lib/cache/revalidate"
import { SUBMISSION_STATUS } from "@/constants/moderation"
import { enforceIpRateLimit } from "@/lib/rate-limit-db"
import { changeLaunchWeekSchema } from "@/lib/validation/launch"

export const POST = async (req: NextRequest) => {
  try {
    const limited = await enforceIpRateLimit(req, {
      scope: "launches-week",
      limit: 10,
      windowMs: 60_000,
    })
    if (limited) return limited

    const session = await auth.api.getSession({ headers: req.headers })
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const parsed = changeLaunchWeekSchema.safeParse(
      await req.json().catch(() => null)
    )
    if (!parsed.success) {
      return NextResponse.json({ error: "Validation failed" }, { status: 422 })
    }

    const { listing, blogSlug } = await changeLaunchWeek({
      ...parsed.data,
      userId: session.user.id,
    })
    // Nothing public shows a listing before it is approved.
    if (listing.status === SUBMISSION_STATUS.APPROVED) {
      revalidateCatalog({
        ...(parsed.data.itemType === "tool"
          ? { toolSlug: listing.slug }
          : { productSlug: listing.slug }),
        blogSlug,
      })
      revalidateUpcoming()
    }
    return NextResponse.json({ data: { booked: true } })
  } catch (error) {
    if (error instanceof LaunchSlotError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      )
    }
    console.error("Failed to change a launch week:", error)
    return NextResponse.json(
      { error: "Failed to change the launch week" },
      { status: 500 }
    )
  }
}
