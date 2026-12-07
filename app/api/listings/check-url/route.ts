import { type NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { isSafeUrl } from "@/lib/ai/url-security"
import {
  findActiveListingByUrl,
  toPublicListingConflict,
} from "@/db/queries/listings/check-url"
import { getClientIp } from "@/lib/rate-limit"
import { consumeDbRateLimit } from "@/lib/rate-limit-db"

export const GET = async (req: NextRequest) => {
  try {
    const rawUrl = req.nextUrl.searchParams.get("url")?.trim() ?? ""
    if (!rawUrl || rawUrl.length > 2048) {
      return NextResponse.json(
        { error: "Missing or invalid url query parameter." },
        { status: 400 }
      )
    }

    const safety = isSafeUrl(rawUrl)
    if (!safety.safe) {
      return NextResponse.json(
        { error: safety.reason || "Invalid HTTPS URL." },
        { status: 400 }
      )
    }

    const clientIp = getClientIp(req)
    const rate = await consumeDbRateLimit({
      key: `check-url:ip:${clientIp}`,
      limit: 30,
      windowMs: 60_000,
    })
    if (!rate.success) {
      return NextResponse.json(
        { error: "Too many URL checks. Please slow down." },
        { status: 429 }
      )
    }

    const session = await auth.api.getSession({ headers: req.headers })
    const result = await findActiveListingByUrl(rawUrl, {
      currentUserId: session?.user?.id ?? null,
      currentUserEmail: session?.user?.email ?? null,
    })

    return NextResponse.json(
      {
        ...result,
        listing: result.listing
          ? toPublicListingConflict(result.listing)
          : null,
      },
      { status: 200 }
    )
  } catch (err) {
    console.error("[Check URL Error]:", err)
    return NextResponse.json(
      { error: "Failed to verify website URL." },
      { status: 500 }
    )
  }
}
