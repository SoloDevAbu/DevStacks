const TURNSTILE_VERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify"

export type TurnstileAction = "ai_autofill" | "listing_claim"

interface TurnstileVerifyResponse {
  success: boolean
  action?: string
  hostname?: string
  "error-codes"?: string[]
}

const getAllowedHostnames = (): Set<string> => {
  const raw = process.env.TURNSTILE_ALLOWED_HOSTNAMES ?? ""
  const entries = raw
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean)

  if (entries.length === 0 && process.env.NODE_ENV !== "production") {
    return new Set(["localhost", "127.0.0.1"])
  }

  return new Set(entries)
}

export const verifyTurnstileToken = async ({
  token,
  action,
  clientIp,
}: {
  token?: string | null
  action: TurnstileAction
  clientIp?: string
}): Promise<{ ok: boolean; error?: string }> => {
  const secretKey = process.env.TURNSTILE_SECRET_KEY?.trim()
  const isProd = process.env.NODE_ENV === "production"

  if (!secretKey) {
    if (isProd) {
      console.error("[Turnstile] TURNSTILE_SECRET_KEY is missing in production.")
      return {
        ok: false,
        error: "Verification service is not configured.",
      }
    }
    console.warn(
      "[Turnstile] TURNSTILE_SECRET_KEY is not set in development; skipping verification."
    )
    return { ok: true }
  }

  const allowedHostnames = getAllowedHostnames()
  if (allowedHostnames.size === 0) {
    console.error("[Turnstile] TURNSTILE_ALLOWED_HOSTNAMES is missing.")
    return {
      ok: false,
      error: "Verification service is not configured.",
    }
  }

  if (typeof token !== "string" || token.length === 0 || token.length > 2048) {
    return {
      ok: false,
      error: "Please complete the human verification challenge and try again.",
    }
  }

  try {
    const body = new URLSearchParams({
      secret: secretKey,
      response: token,
    })
    if (clientIp) {
      body.set("remoteip", clientIp)
    }

    const res = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      signal: AbortSignal.timeout(8_000),
      body,
    })

    if (!res.ok) {
      return {
        ok: false,
        error: "Verification check failed. Please try again.",
      }
    }

    const result = (await res.json()) as TurnstileVerifyResponse
    const hostname = result.hostname?.toLowerCase() ?? ""

    if (
      !result.success ||
      result.action !== action ||
      !allowedHostnames.has(hostname)
    ) {
      return {
        ok: false,
        error: "Verification check did not pass. Please retry.",
      }
    }

    return { ok: true }
  } catch (err) {
    console.error("[Turnstile] Siteverify request error:", err)
    return {
      ok: false,
      error: "Unable to verify request. Please try again.",
    }
  }
}
