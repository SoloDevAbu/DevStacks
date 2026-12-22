import { type NextRequest, NextResponse } from "next/server"
import { isCronAuthorized } from "@/lib/auth/cron"
import { runDailyBadgeJobs } from "@/lib/badges/daily-jobs"

export const dynamic = "force-dynamic"

export const POST = async (req: NextRequest) => {
  if (!isCronAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { winnerEmails, badges } = await runDailyBadgeJobs()

  // A null result means that job failed. The status makes the Worker log show it.
  return NextResponse.json(
    {
      winnerEmails,
      checked: badges?.length ?? null,
      removed: badges?.filter((result) => result.wasRemoved).length ?? null,
      results: badges,
    },
    { status: winnerEmails && badges ? 200 : 500 }
  )
}
