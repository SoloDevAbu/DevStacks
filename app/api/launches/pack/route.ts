import { type NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { LaunchSlotError } from "@/db/queries/launches/book"
import { getLaunchPackBalance } from "@/db/queries/payments/launch-packs"
import { applyPackLaunch } from "@/db/queries/payments/settle-listing"
import { finishPaidListing } from "@/lib/payments/finish-paid-listing"
import { enforceIpRateLimit } from "@/lib/rate-limit-db"
import { applyPackLaunchSchema } from "@/lib/validation/launch"
import { getPackDodoProductId } from "@/constants/launch-pack"

export const GET = async (req: NextRequest) => {
  try {
    const session = await auth.api.getSession({ headers: req.headers })
    const balance = session?.user
      ? await getLaunchPackBalance(session.user.id)
      : null
    return NextResponse.json({
      data: { isOnSale: Boolean(getPackDodoProductId()), balance },
    })
  } catch (error) {
    console.error("Failed to read a launch pack:", error)
    return NextResponse.json(
      { error: "Failed to read your launch pack" },
      { status: 500 }
    )
  }
}

export const POST = async (req: NextRequest) => {
  try {
    const limited = await enforceIpRateLimit(req, {
      scope: "launches-pack",
      limit: 10,
      windowMs: 60_000,
    })
    if (limited) return limited

    const session = await auth.api.getSession({ headers: req.headers })
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const parsed = applyPackLaunchSchema.safeParse(
      await req.json().catch(() => null)
    )
    if (!parsed.success) {
      return NextResponse.json({ error: "Validation failed" }, { status: 422 })
    }

    const userId = session.user.id
    const balance = await getLaunchPackBalance(userId)
    if (!balance) {
      return NextResponse.json(
        { error: "You have no pack launches left." },
        { status: 409 }
      )
    }

    const settlement = await applyPackLaunch({
      ...parsed.data,
      packPaymentId: balance.nextPaymentId,
      userId,
    })
    if (settlement.outcome === "applied") {
      const { itemType, listing, blogSlug } = settlement
      await finishPaidListing(userId, itemType, listing, blogSlug)
    }
    return NextResponse.json({ data: { applied: true } })
  } catch (error) {
    if (error instanceof LaunchSlotError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      )
    }
    console.error("Failed to use a pack launch:", error)
    return NextResponse.json(
      { error: "Failed to use a pack launch" },
      { status: 500 }
    )
  }
}
