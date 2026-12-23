import test from "node:test"
import assert from "node:assert/strict"
import type { NextRequest } from "next/server"
import {
  getDemoVideoEmbed,
  getOutboundUrl,
  normalizeCanonicalUrl,
  safeHttpHref,
} from "@/utils/urls"
import { fetchHtmlSafely, isSafeUrl, normalizeUrl } from "@/lib/ai/url-security"
import { verifyTurnstileToken } from "@/lib/security/turnstile"
import { getClientIp } from "@/lib/rate-limit"
import {
  resolveListingClaimSchema,
  submitListingClaimSchema,
} from "@/lib/validation/claim"
import {
  submitProductLaunchSchema,
  submitProductSchema,
} from "@/lib/validation/product"
import {
  submitToolLaunchSchema,
  submitToolSchema,
} from "@/lib/validation/tool"
import {
  LaunchSlotError,
  resolveTargetLaunchWeek,
} from "@/db/queries/launches/book"
import { getCurrentWeek, getUpcomingLaunchWeeks, shiftWeek } from "@/utils/iso-weeks"
import {
  CLAIM_REASON,
  CLAIM_RESOLUTION_ACTION,
} from "@/constants/claims"
import {
  isMatchOwnedByUser,
  sanitizeMakerName,
  toPublicListingConflict,
} from "@/db/queries/listings/check-url"
import { buildUrlCacheCandidates } from "@/db/queries/ai/url-cache"

test("normalizeCanonicalUrl canonicalizes scheme, www, ports, trailing slashes, tracking params, and hashes", () => {
  assert.equal(normalizeCanonicalUrl(""), "")
  assert.equal(normalizeCanonicalUrl("   "), "")
  assert.equal(normalizeCanonicalUrl("https://www.Abc.COM/"), "https://abc.com")
  assert.equal(normalizeCanonicalUrl("https://abc.com:443/"), "https://abc.com")
  assert.equal(normalizeCanonicalUrl("HTTP://Example.COM/Docs//v1/"), "https://example.com/Docs/v1")
  assert.equal(normalizeCanonicalUrl("https://example.com./"), "https://example.com")
  assert.equal(
    normalizeCanonicalUrl("http://www.abc.com:80/docs/?utm_source=x&z=2&a=1&ref=hn#top"),
    "https://abc.com/docs?a=1&z=2"
  )
  assert.equal(normalizeCanonicalUrl("abc.com/pricing/"), "https://abc.com/pricing")
  assert.equal(
    normalizeUrl("https://www.Example.com/app/?fbclid=123&gclid=456&_ga=7"),
    "https://example.com/app"
  )
})

test("isSafeUrl rejects private IPv4, IPv6, loopback, link-local, and non-HTTPS URLs", () => {
  const blocked = [
    "http://example.com",
    "https://localhost",
    "https://sub.localhost",
    "https://127.0.0.1",
    "https://10.0.0.5",
    "https://172.16.0.1",
    "https://192.168.1.1",
    "https://169.254.169.254/latest/meta-data",
    "https://[::1]/",
    "https://[::ffff:127.0.0.1]/",
    "https://[::ffff:7f00:1]/",
    "https://[fe80::1]/",
    "https://[fc00::1]/",
    "https://user:pass@example.com",
    "https://example.com:8443",
    "https://224.0.0.1",
    "https://198.18.0.1",
    "https://192.0.2.1",
  ]

  for (const url of blocked) {
    const result = isSafeUrl(url)
    assert.equal(result.safe, false, `Expected ${url} to be blocked`)
  }

  assert.equal(isSafeUrl("https://launchnests.com").safe, true)
  assert.equal(isSafeUrl("https://docs.example.io/api").safe, true)
})

test("fetchHtmlSafely blocks SSRF redirect hops to private networks and excessive redirects", async () => {
  const originalFetch = globalThis.fetch

  try {
    globalThis.fetch = (async () =>
      new Response(null, {
        status: 302,
        headers: { location: "https://[::ffff:127.0.0.1]/admin" },
      })) as typeof fetch

    await assert.rejects(
      () => fetchHtmlSafely("https://public.example.com"),
      /prohibited|Unsafe/i
    )

    globalThis.fetch = (async () =>
      new Response(null, {
        status: 302,
        headers: { location: "https://public.example.com/loop" },
      })) as typeof fetch

    await assert.rejects(
      () => fetchHtmlSafely("https://public.example.com/start"),
      /redirected too many times/i
    )
  } finally {
    globalThis.fetch = originalFetch
  }
})

test("verifyTurnstileToken fails closed in production and validates action + hostname", async () => {
  const originalFetch = globalThis.fetch
  const prevEnv = { ...process.env }

  try {
    Object.assign(process.env, { NODE_ENV: "production" })
    delete process.env.TURNSTILE_SECRET_KEY
    delete process.env.TURNSTILE_ALLOWED_HOSTNAMES

    const missingSecret = await verifyTurnstileToken({
      token: "test-token",
      action: "ai_autofill",
    })
    assert.equal(missingSecret.ok, false)

    process.env.TURNSTILE_SECRET_KEY = "secret-key"
    process.env.TURNSTILE_ALLOWED_HOSTNAMES = "launchnests.com,www.launchnests.com"

    const emptyToken = await verifyTurnstileToken({
      token: "",
      action: "ai_autofill",
    })
    assert.equal(emptyToken.ok, false)

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          success: true,
          action: "wrong_action",
          hostname: "launchnests.com",
        }),
        { status: 200 }
      )) as typeof fetch

    const badAction = await verifyTurnstileToken({
      token: "valid-token",
      action: "ai_autofill",
    })
    assert.equal(badAction.ok, false)

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          success: true,
          action: "ai_autofill",
          hostname: "evil.example.com",
        }),
        { status: 200 }
      )) as typeof fetch

    const badHostname = await verifyTurnstileToken({
      token: "valid-token",
      action: "ai_autofill",
    })
    assert.equal(badHostname.ok, false)

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          success: true,
          action: "ai_autofill",
          hostname: "www.launchnests.com",
        }),
        { status: 200 }
      )) as typeof fetch

    const okResult = await verifyTurnstileToken({
      token: "valid-token",
      action: "ai_autofill",
      clientIp: "203.0.113.10",
    })
    assert.equal(okResult.ok, true)
  } finally {
    globalThis.fetch = originalFetch
    process.env = prevEnv
  }
})

test("listing claim validation schemas enforce required fields and bounds", () => {
  const validClaim = submitListingClaimSchema.safeParse({
    itemType: "product",
    itemId: "550e8400-e29b-41d4-a716-446655440000",
    websiteUrl: "https://example.com",
    reporterEmail: "founder@example.com",
    reason: CLAIM_REASON.OWNERSHIP_CLAIM,
    proofDetails: "I am the founder at founder@example.com and can verify DNS TXT.",
  })
  assert.equal(validClaim.success, true)

  const shortDetails = submitListingClaimSchema.safeParse({
    itemType: "tool",
    itemId: "550e8400-e29b-41d4-a716-446655440000",
    websiteUrl: "https://example.com",
    reporterEmail: "founder@example.com",
    reason: CLAIM_REASON.UNAUTHORIZED_LISTING,
    proofDetails: "Too short",
  })
  assert.equal(shortDetails.success, false)

  const validResolve = resolveListingClaimSchema.safeParse({
    action: CLAIM_RESOLUTION_ACTION.TRANSFER_OWNERSHIP,
    adminNote: "Verified domain email",
  })
  assert.equal(validResolve.success, true)
})

test("sanitizeMakerName never leaks email addresses and isMatchOwnedByUser matches userId or case-insensitive email", () => {
  assert.equal(sanitizeMakerName("Alice Builder"), "Alice Builder")
  assert.equal(sanitizeMakerName("   "), null)
  assert.equal(sanitizeMakerName("alice@example.com"), null)

  assert.equal(
    isMatchOwnedByUser({
      submitterId: "user-1",
      submitterEmail: "maker@example.com",
      currentUserId: "user-1",
      currentUserEmail: "other@example.com",
    }),
    true
  )
  assert.equal(
    isMatchOwnedByUser({
      submitterId: "user-1",
      submitterEmail: "Maker@Example.com",
      currentUserId: "user-2",
      currentUserEmail: "maker@example.com",
    }),
    true
  )
  assert.equal(
    isMatchOwnedByUser({
      submitterId: "user-1",
      submitterEmail: "maker@example.com",
      currentUserId: "user-2",
      currentUserEmail: "stranger@example.com",
    }),
    false
  )
})

test("buildUrlCacheCandidates matches legacy www and trailing-slash cache keys", () => {
  const candidates = buildUrlCacheCandidates("https://abc.com/docs")
  assert.deepEqual(candidates.sort(), [
    "https://abc.com/docs",
    "https://abc.com/docs/",
    "https://www.abc.com/docs",
    "https://www.abc.com/docs/",
  ])
})

test("URL helpers and validation reject javascript/data XSS payloads", () => {
  assert.equal(safeHttpHref("javascript:alert(1)"), null)
  assert.equal(safeHttpHref("javascript:alert(1)//youtube.com"), null)
  assert.equal(safeHttpHref("data:text/html,<script>alert(1)</script>"), null)
  assert.equal(getOutboundUrl("javascript:alert(1)"), "#")
  assert.equal(getDemoVideoEmbed("javascript:alert(1)//youtube.com"), null)
  assert.deepEqual(getDemoVideoEmbed("https://youtu.be/dQw4w9WgXcQ"), {
    kind: "iframe",
    src: "https://www.youtube.com/embed/dQw4w9WgXcQ",
  })

  const xssClaim = submitListingClaimSchema.safeParse({
    itemType: "product",
    itemId: "550e8400-e29b-41d4-a716-446655440000",
    websiteUrl: "javascript:alert(1)",
    reporterEmail: "founder@example.com",
    reason: CLAIM_REASON.OWNERSHIP_CLAIM,
    proofDetails: "Valid length proof description for testing XSS rejection.",
  })
  assert.equal(xssClaim.success, false)

  const xssProduct = submitProductSchema.safeParse({
    submitterId: "user-1",
    name: "Test App",
    tagline: "A great developer product",
    description: "Long enough description for product schema validation checks.",
    websiteUrl: "https://example.com",
    githubUrl: "javascript:alert(1)",
    category: "Developer Tools",
  })
  assert.equal(xssProduct.success, false)
})

test("getClientIp validates IP syntax and toPublicListingConflict redacts pending slugs", () => {
  const mkReq = (headers: Record<string, string>) =>
    ({ headers: new Headers(headers) }) as unknown as NextRequest

  assert.equal(getClientIp(mkReq({ "cf-connecting-ip": "203.0.113.5" })), "203.0.113.5")
  assert.equal(
    getClientIp(mkReq({ "cf-connecting-ip": "not-an-ip-injection-payload" })),
    "unknown"
  )
  assert.equal(
    getClientIp(mkReq({ "x-forwarded-for": "198.51.100.2, 10.0.0.1" })),
    "198.51.100.2"
  )

  const redacted = toPublicListingConflict({
    id: "id-1",
    slug: "secret-stealth-launch",
    name: "StealthApp",
    itemType: "product",
    status: "pending",
    websiteUrl: "https://stealth.example.com",
    makerName: "Alice",
    isOwner: false,
  })
  assert.equal(redacted.slug, "")

  const ownerView = toPublicListingConflict({
    id: "id-1",
    slug: "secret-stealth-launch",
    name: "StealthApp",
    itemType: "product",
    status: "pending",
    websiteUrl: "https://stealth.example.com",
    makerName: "Alice",
    isOwner: true,
  })
  assert.equal(ownerView.slug, "secret-stealth-launch")
})

test("launch submission schemas allow pre-dialog validation without week but require explicit week on API submission", () => {
  const baseProduct = {
    submitterId: "user-1",
    name: "Test Product",
    tagline: "A great developer product",
    description: "Long enough description for product schema validation checks.",
    websiteUrl: "https://example.com",
    category: "Developer Tools",
    launchYear: undefined,
    launchWeek: undefined,
  }

  assert.equal(submitProductSchema.safeParse(baseProduct).success, true)
  assert.equal(submitProductLaunchSchema.safeParse(baseProduct).success, false)
  assert.equal(
    submitProductLaunchSchema.safeParse({
      ...baseProduct,
      launchYear: 2026,
      launchWeek: 52,
    }).success,
    true
  )

  const baseTool = {
    name: "Test Tool",
    tagline: "A great developer tool",
    description: "Long enough description for tool schema validation checks.",
    websiteUrl: "https://example.com",
    category: "Developer Tools",
    launchYear: undefined,
    launchWeek: undefined,
  }

  assert.equal(submitToolSchema.safeParse(baseTool).success, true)
  assert.equal(submitToolLaunchSchema.safeParse(baseTool).success, false)
  assert.equal(
    submitToolLaunchSchema.safeParse({
      ...baseTool,
      launchYear: 2026,
      launchWeek: 52,
    }).success,
    true
  )
})

test("resolveTargetLaunchWeek enforces explicit upcoming weeks and blocks past, current, and far-future weeks", () => {
  const fixedNow = new Date("2026-12-16T12:00:00Z")
  const current = getCurrentWeek(fixedNow)
  const upcoming = getUpcomingLaunchWeeks(fixedNow)
  const past = shiftWeek(current.year, current.week, -1)
  const beyondHorizon = shiftWeek(
    upcoming[upcoming.length - 1].isoYear,
    upcoming[upcoming.length - 1].isoWeek,
    1
  )

  assert.throws(
    () =>
      resolveTargetLaunchWeek({
        requireExplicitSlot: true,
        now: fixedNow,
      }),
    (err: unknown) => err instanceof LaunchSlotError && err.status === 400
  )

  assert.throws(
    () =>
      resolveTargetLaunchWeek({
        launchYear: current.year,
        launchWeek: current.week,
        requireExplicitSlot: true,
        now: fixedNow,
      }),
    LaunchSlotError
  )

  assert.throws(
    () =>
      resolveTargetLaunchWeek({
        launchYear: past.year,
        launchWeek: past.week,
        requireExplicitSlot: true,
        now: fixedNow,
      }),
    LaunchSlotError
  )

  assert.throws(
    () =>
      resolveTargetLaunchWeek({
        launchYear: beyondHorizon.year,
        launchWeek: beyondHorizon.week,
        requireExplicitSlot: true,
        now: fixedNow,
      }),
    LaunchSlotError
  )

  const valid = resolveTargetLaunchWeek({
    launchYear: upcoming[2].isoYear,
    launchWeek: upcoming[2].isoWeek,
    requireExplicitSlot: true,
    now: fixedNow,
  })
  assert.deepEqual(valid, {
    launchYear: upcoming[2].isoYear,
    launchWeek: upcoming[2].isoWeek,
  })

  const defaultFallback = resolveTargetLaunchWeek({
    requireExplicitSlot: false,
    now: fixedNow,
  })
  assert.deepEqual(defaultFallback, {
    launchYear: upcoming[0].isoYear,
    launchWeek: upcoming[0].isoWeek,
  })
})
