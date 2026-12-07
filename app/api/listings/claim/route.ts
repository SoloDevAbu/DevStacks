import { type NextRequest, NextResponse, after } from "next/server"
import { auth } from "@/lib/auth"
import { submitListingClaimSchema } from "@/lib/validation/claim"
import {
  ClaimConflictError,
  createListingClaim,
} from "@/db/queries/listings/claims"
import { getClientIp } from "@/lib/rate-limit"
import { consumeDbRateLimit } from "@/lib/rate-limit-db"
import { verifyTurnstileToken } from "@/lib/security/turnstile"
import { sendListingClaimAdminAlert } from "@/lib/email/claims"

export const POST = async (req: NextRequest) => {
  try {
    const session = await auth.api.getSession({ headers: req.headers })
    const userId = session?.user?.id ?? null
    const userEmail = session?.user?.email ?? null
    const clientIp = getClientIp(req)

    const body = await req.json().catch(() => null)
    const parsed = submitListingClaimSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid claim submission.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      )
    }

    const {
      itemType,
      itemId,
      websiteUrl,
      reporterEmail,
      reason,
      proofDetails,
      turnstileToken,
    } = parsed.data

    if (!userId || turnstileToken) {
      const turnstile = await verifyTurnstileToken({
        token: turnstileToken,
        action: "listing_claim",
        clientIp,
      })
      if (!turnstile.ok) {
        return NextResponse.json(
          { error: turnstile.error || "Verification failed." },
          { status: 403 }
        )
      }
    }

    const dayMs = 24 * 60 * 60 * 1000
    const ipLimit = await consumeDbRateLimit({
      key: `listing-claim:ip:${clientIp}`,
      limit: 3,
      windowMs: dayMs,
    })
    if (!ipLimit.success) {
      return NextResponse.json(
        {
          error:
            "Daily claim submission limit reached from your connection. Please try again tomorrow.",
        },
        { status: 429 }
      )
    }

    const emailLimit = await consumeDbRateLimit({
      key: `listing-claim:email:${reporterEmail.trim().toLowerCase()}`,
      limit: 3,
      windowMs: dayMs,
    })
    if (!emailLimit.success) {
      return NextResponse.json(
        {
          error:
            "Daily claim submission limit reached for this email address.",
        },
        { status: 429 }
      )
    }

    if (userId) {
      const userLimit = await consumeDbRateLimit({
        key: `listing-claim:user:${userId}`,
        limit: 3,
        windowMs: dayMs,
      })
      if (!userLimit.success) {
        return NextResponse.json(
          {
            error:
              "Daily claim submission limit reached for your account.",
          },
          { status: 429 }
        )
      }
    }

    const { claim, listingName } = await createListingClaim({
      itemType,
      itemId,
      websiteUrl,
      reporterUserId: userId,
      reporterEmail,
      reason,
      proofDetails,
    })

    after(() =>
      sendListingClaimAdminAlert({
        claimId: claim.id,
        listingName,
        itemType,
        websiteUrl: claim.websiteUrl,
        reporterEmail: claim.reporterEmail,
        reporterAccountEmail: userEmail,
        reason,
        proofDetails: claim.proofDetails,
      })
    )

    return NextResponse.json(
      { success: true, data: { id: claim.id, status: claim.status } },
      { status: 201 }
    )
  } catch (err: unknown) {
    if (err instanceof ClaimConflictError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    console.error("[Listing Claim Error]:", err)
    return NextResponse.json(
      { error: "Failed to submit claim. Please try again." },
      { status: 500 }
    )
  }
}
