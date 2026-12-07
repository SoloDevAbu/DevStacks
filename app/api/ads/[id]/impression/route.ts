import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { getAdWithTargetUrl, incrementAdImpression } from "@/db/queries/ads"
import { getClientIp } from "@/lib/rate-limit"
import { isDeduplicatedDb } from "@/lib/rate-limit-db"
import { AD_TRACKING_RATE_LIMIT } from "@/constants/ads"

const uuidSchema = z.string().uuid()

export const POST = async (
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) => {
  try {
    const { id } = await context.params
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ ok: false }, { status: 400 })
    }

    const ad = await getAdWithTargetUrl(id)
    if (!ad) {
      return NextResponse.json({ ok: false }, { status: 404 })
    }

    const ip = getClientIp(req)

    if (
      await isDeduplicatedDb(
        `ad-imp:${id}:${ip}`,
        AD_TRACKING_RATE_LIMIT.IMPRESSION_WINDOW_MS
      )
    ) {
      return NextResponse.json({ ok: true, deduplicated: true })
    }

    await incrementAdImpression(id)
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("Ad impression tracking error:", error)
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
