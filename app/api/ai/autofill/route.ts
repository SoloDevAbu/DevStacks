import { type NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { isAdminUser } from "@/lib/auth/admin"
import { normalizeUrl, isSafeUrl, fetchHtmlSafely } from "@/lib/ai/url-security"
import { parseHtmlContent } from "@/lib/ai/html-parser"
import { extractProductDetailsWithGemini } from "@/lib/ai/gemini-extractor"
import { matchDetectedTechToTools } from "@/lib/ai/tool-matcher"
import { getCachedUrlAiData, upsertUrlAiCache } from "@/db/queries/ai/url-cache"
import {
  findActiveListingByUrl,
  toPublicListingConflict,
} from "@/db/queries/listings/check-url"
import { getClientIp } from "@/lib/rate-limit"
import {
  consumeDbRateLimit,
  hasDbCacheFlag,
  setDbCacheFlag,
} from "@/lib/rate-limit-db"
import { verifyTurnstileToken } from "@/lib/security/turnstile"
import { LISTING_URL_CONFLICT_CODE } from "@/constants/claims"
import type { ExtractedAiData } from "@/db/schema"
import { z } from "zod"

const autofillRequestSchema = z.object({
  url: z.string().trim().min(1, "URL is required").max(2048, "URL is too long"),
  forceRefresh: z.boolean().optional().default(false),
  turnstileToken: z.string().optional(),
})

const parsePositiveIntEnv = (value: string | undefined, fallback: number) => {
  const parsed = Number.parseInt(value ?? "", 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

const NEGATIVE_CACHE_TTL_MS = 15 * 60 * 1000

export const POST = async (req: NextRequest) => {
  try {
    // 1. Optional session resolution (anonymous visitors are allowed with Turnstile + caps)
    const session = await auth.api.getSession({
      headers: req.headers,
    })
    const userId = session?.user?.id ?? null
    const userEmail = session?.user?.email ?? null
    const isAdmin = isAdminUser(session?.user)
    const clientIp = getClientIp(req)

    // 2. Validate request & lock forceRefresh for non-admins
    const body = await req.json().catch(() => null)
    const parsed = autofillRequestSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload", details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const url = parsed.data.url
    const forceRefresh = isAdmin ? parsed.data.forceRefresh : false
    const turnstileToken = parsed.data.turnstileToken

    // 3. Turnstile verification (required for unauthenticated calls; also verified if supplied)
    if (!userId || turnstileToken) {
      const turnstile = await verifyTurnstileToken({
        token: turnstileToken,
        action: "ai_autofill",
        clientIp,
      })
      if (!turnstile.ok) {
        return NextResponse.json(
          { error: turnstile.error || "Verification failed." },
          { status: 403 }
        )
      }
    }

    // 4. DB-backed burst limit before network/DB catalog lookups
    const burstResult = await consumeDbRateLimit(
      userId
        ? {
            key: `ai-autofill:burst:user:${userId}`,
            limit: 15,
            windowMs: 5 * 60 * 1000,
          }
        : {
            key: `ai-autofill:burst:ip:${clientIp}`,
            limit: 8,
            windowMs: 5 * 60 * 1000,
          }
    )
    if (!burstResult.success) {
      return NextResponse.json(
        {
          error:
            "Too many autofill requests. Please wait a few minutes and try again.",
        },
        { status: 429 }
      )
    }

    // 5. URL safety & canonicalization
    const safety = isSafeUrl(url)
    if (!safety.safe) {
      return NextResponse.json(
        { error: safety.reason || "The provided URL is not allowed." },
        { status: 400 }
      )
    }

    const normalizedUrl = normalizeUrl(url)

    // 6. Existing launch uniqueness check (before AI cache or Gemini)
    const existing = await findActiveListingByUrl(normalizedUrl, {
      currentUserId: userId,
      currentUserEmail: userEmail,
    })
    if (existing.exists && existing.listing) {
      return NextResponse.json(
        {
          error: `This website URL has already been submitted as ${existing.listing.name}.`,
          code: LISTING_URL_CONFLICT_CODE,
          existingListing: toPublicListingConflict(existing.listing),
        },
        { status: 409 }
      )
    }

    // 7. Permanent AI cache check + negative cache check
    if (!forceRefresh) {
      const cachedData = await getCachedUrlAiData(normalizedUrl)
      if (cachedData) {
        return NextResponse.json(
          {
            success: true,
            cached: true,
            data: cachedData,
          },
          { status: 200 }
        )
      }

      const recentlyFailed = await hasDbCacheFlag(
        `ai-autofill:fail:${normalizedUrl}`
      )
      if (recentlyFailed) {
        return NextResponse.json(
          {
            error:
              "This website could not be reached recently. Please verify it is online or fill in the details manually.",
          },
          { status: 422 }
        )
      }
    }

    // 8. SSRF-safe fetch & HTML parse (fetch the validated input URL so www.-only hosts succeed)
    let html: string
    try {
      const res = await fetchHtmlSafely(url.trim())
      html = res.html
    } catch (fetchErr: unknown) {
      await setDbCacheFlag(
        `ai-autofill:fail:${normalizedUrl}`,
        NEGATIVE_CACHE_TTL_MS
      ).catch(() => {})
      const errorMsg =
        fetchErr instanceof Error
          ? fetchErr.message
          : "Unable to access the website. Please ensure it is publicly online."
      return NextResponse.json({ error: errorMsg }, { status: 422 })
    }

    const parsedHtml = parseHtmlContent(html, url.trim())
    if (!parsedHtml.cleanedText || parsedHtml.cleanedText.length < 30) {
      await setDbCacheFlag(
        `ai-autofill:fail:${normalizedUrl}`,
        NEGATIVE_CACHE_TTL_MS
      ).catch(() => {})
      return NextResponse.json(
        {
          error:
            "Could not extract sufficient text content from this website. Please fill in the details manually.",
        },
        { status: 422 }
      )
    }

    // 9. Strict fresh-LLM DB-backed quotas & global daily cap (only when calling Gemini)
    if (userId) {
      const cooldown = await consumeDbRateLimit({
        key: `ai-autofill:cooldown:user:${userId}`,
        limit: 1,
        windowMs: 5_000,
      })
      if (!cooldown.success) {
        return NextResponse.json(
          { error: "Please wait 5 seconds before triggering another AI request." },
          { status: 429 }
        )
      }

      const daily = await consumeDbRateLimit({
        key: `ai-autofill:daily:user:${userId}`,
        limit: 5,
        windowMs: 24 * 60 * 60 * 1000,
      })
      if (!daily.success) {
        return NextResponse.json(
          {
            error:
              "Daily AI autofill limit reached (5 fresh URLs per day). Try again tomorrow.",
          },
          { status: 429 }
        )
      }

      const monthly = await consumeDbRateLimit({
        key: `ai-autofill:monthly:user:${userId}`,
        limit: 30,
        windowMs: 30 * 24 * 60 * 60 * 1000,
      })
      if (!monthly.success) {
        return NextResponse.json(
          { error: "Monthly AI autofill limit reached (30 URLs per month)." },
          { status: 429 }
        )
      }
    } else {
      const anonCooldown = await consumeDbRateLimit({
        key: `ai-autofill:cooldown:ip:${clientIp}`,
        limit: 1,
        windowMs: 15_000,
      })
      if (!anonCooldown.success) {
        return NextResponse.json(
          { error: "Please wait 15 seconds before trying another AI autofill." },
          { status: 429 }
        )
      }

      const anonDailyLimit = parsePositiveIntEnv(
        process.env.AI_AUTOFILL_ANON_DAILY_LIMIT,
        3
      )
      const anonDaily = await consumeDbRateLimit({
        key: `ai-autofill:daily:ip:${clientIp}`,
        limit: anonDailyLimit,
        windowMs: 24 * 60 * 60 * 1000,
      })
      if (!anonDaily.success) {
        return NextResponse.json(
          {
            error: `Daily anonymous AI autofill limit reached (${anonDailyLimit} fresh URLs per day). Sign in with Google or fill in details manually.`,
          },
          { status: 429 }
        )
      }

      const globalDailyLimit = parsePositiveIntEnv(
        process.env.AI_AUTOFILL_ANON_GLOBAL_DAILY_LIMIT,
        250
      )
      const todayKey = new Date().toISOString().slice(0, 10)
      const globalCap = await consumeDbRateLimit({
        key: `ai-autofill:global:anon:${todayKey}`,
        limit: globalDailyLimit,
        windowMs: 24 * 60 * 60 * 1000,
      })
      if (!globalCap.success) {
        return NextResponse.json(
          {
            error:
              "Anonymous AI autofill capacity is temporarily full. Sign in with Google to continue or fill in details manually.",
          },
          { status: 429 }
        )
      }
    }

    // 10. Gemini structured extraction & permanent cache upsert
    let geminiData
    try {
      geminiData = await extractProductDetailsWithGemini({
        url: normalizedUrl,
        title: parsedHtml.title,
        metaDescription: parsedHtml.metaDescription,
        cleanedText: parsedHtml.cleanedText,
      })
    } catch (aiErr: unknown) {
      console.error("[AI Autofill - Gemini API Error]:", aiErr)
      return NextResponse.json(
        {
          error:
            "AI generation service is temporarily unavailable. Please try again or fill in the form manually.",
        },
        { status: 502 }
      )
    }

    const builtWithTools = await matchDetectedTechToTools(geminiData.techStack)

    const assembledData: ExtractedAiData = {
      name: geminiData.name,
      tagline: geminiData.tagline,
      description: geminiData.description,
      problemStatement: geminiData.problemStatement,
      solution: geminiData.solution,
      uniqueValue: geminiData.uniqueValue,
      useCases: geminiData.useCases,
      platforms: geminiData.platforms,
      tags: geminiData.tags,
      category: geminiData.category,
      builtWithTools,
      githubUrl: parsedHtml.socialLinks.githubUrl,
      twitterUrl: parsedHtml.socialLinks.twitterUrl,
      linkedinUrl: parsedHtml.socialLinks.linkedinUrl,
      discordUrl: parsedHtml.socialLinks.discordUrl,
      appStoreUrl: parsedHtml.socialLinks.appStoreUrl,
      playStoreUrl: parsedHtml.socialLinks.playStoreUrl,
      chromeExtensionUrl: parsedHtml.socialLinks.chromeExtensionUrl,
    }

    await upsertUrlAiCache({
      normalizedUrl,
      extractedData: assembledData,
      userId: userId ?? undefined,
    })

    return NextResponse.json(
      {
        success: true,
        cached: false,
        data: assembledData,
      },
      { status: 200 }
    )
  } catch (err: unknown) {
    console.error("[AI Autofill - Unexpected Error]:", err)
    return NextResponse.json(
      { error: "An unexpected error occurred while analyzing the website." },
      { status: 500 }
    )
  }
}
