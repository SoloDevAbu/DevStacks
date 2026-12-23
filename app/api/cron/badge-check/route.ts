import { type NextRequest, NextResponse } from "next/server"
import { isCronAuthorized } from "@/lib/auth/cron"
import { runDailyBadgeJobs } from "@/lib/badges/daily-jobs"

export const dynamic = "force-dynamic"

export const POST = async (req: NextRequest) => {
  if (!isCronAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { isOk, winnerEmails, badges } = await runDailyBadgeJobs()

  // A null result means that whole job failed. worker.ts turns the error status into a
  // failed scheduled run, which Cloudflare lists even when the log line is not kept.
  return NextResponse.json(
    {
      winnerEmails,
      checked: badges?.length ?? null,
      removed: badges?.filter((result) => result.wasRemoved).length ?? null,
      results: badges,
    },
    { status: isOk ? 200 : 500 }
  )
}
