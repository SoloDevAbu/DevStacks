import { type NextRequest, NextResponse } from "next/server"
import {
  DOFOLLOW_CHECKER_CONFIG,
  SITE_CHECK_ERRORS,
} from "@/constants/free-tools"
import { runDofollowCheck } from "@/lib/free-tools/dofollow-checker"
import { parseSiteUrl } from "@/lib/free-tools/site-url"
import { enforceIpRateLimit } from "@/lib/rate-limit-db"
import type { DofollowCheckerReport } from "@/types/free-tools"

export const POST = async (req: NextRequest) => {
  const limited = await enforceIpRateLimit(req, {
    scope: "free-tools:dofollow-checker",
    limit: 15,
    windowMs: 60_000,
  })
  if (limited) return limited

  const body = (await req.json().catch(() => null)) as {
    url?: unknown
    targetUrl?: unknown
  } | null

  const pageUrl = parseSiteUrl(body?.url)
  if (!pageUrl) {
    return NextResponse.json(
      { error: SITE_CHECK_ERRORS.INVALID_URL },
      { status: 400 }
    )
  }

  const rawTarget =
    typeof body?.targetUrl === "string" ? body.targetUrl.trim() : ""
  const targetUrl = rawTarget ? parseSiteUrl(rawTarget) : null
  if (rawTarget && !targetUrl) {
    return NextResponse.json(
      { error: DOFOLLOW_CHECKER_CONFIG.INVALID_TARGET_URL },
      { status: 400 }
    )
  }

  const outcome = await runDofollowCheck(pageUrl, targetUrl)
  if (outcome.kind === "error") {
    return NextResponse.json(
      { error: outcome.message },
      { status: outcome.status }
    )
  }

  return NextResponse.json<DofollowCheckerReport>(outcome.report)
}
