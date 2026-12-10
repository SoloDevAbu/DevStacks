import { createHash } from "node:crypto"
import { NextResponse, after, type NextRequest } from "next/server"
import { db } from "@/db"
import { rateLimitBuckets } from "@/db/schema"
import { getClientIp } from "@/lib/rate-limit"
import { and, eq, gt, lt, sql } from "drizzle-orm"

export interface DbRateLimitResult {
  success: boolean
  limit: number
  remaining: number
  reset: number
  resetSeconds: number
}

const MAX_BUCKET_KEY_LENGTH = 180

const normalizeBucketKey = (rawKey: string): string => {
  if (rawKey.length <= MAX_BUCKET_KEY_LENGTH) return rawKey
  const prefix = rawKey.slice(0, 64)
  const digest = createHash("sha256").update(rawKey).digest("hex")
  return `${prefix}:${digest}`
}

export const pruneExpiredRateLimitBuckets = async (): Promise<void> => {
  const staleBefore = new Date(Date.now() - 24 * 60 * 60 * 1000)
  await db
    .delete(rateLimitBuckets)
    .where(lt(rateLimitBuckets.resetAt, staleBefore))
}

const scheduleCleanup = () => {
  if (Math.random() > 0.01) return
  try {
    after(() =>
      pruneExpiredRateLimitBuckets().catch((err) => {
        console.error("[RateLimit] Expired bucket cleanup failed:", err)
      })
    )
  } catch {
    // `after()` is unavailable outside Next.js request contexts; daily cron also prunes stale rows.
  }
}

export const consumeDbRateLimit = async ({
  key,
  limit,
  windowMs,
}: {
  key: string
  limit: number
  windowMs: number
}): Promise<DbRateLimitResult> => {
  const safeKey = normalizeBucketKey(key)
  const now = new Date()
  const nextResetAt = new Date(now.getTime() + windowMs)

  const [row] = await db
    .insert(rateLimitBuckets)
    .values({
      key: safeKey,
      count: 1,
      resetAt: nextResetAt,
    })
    .onConflictDoUpdate({
      target: rateLimitBuckets.key,
      set: {
        count: sql`CASE WHEN ${rateLimitBuckets.resetAt} <= NOW() THEN 1 ELSE ${rateLimitBuckets.count} + 1 END`,
        resetAt: sql`CASE WHEN ${rateLimitBuckets.resetAt} <= NOW() THEN ${nextResetAt.toISOString()}::timestamptz ELSE ${rateLimitBuckets.resetAt} END`,
      },
    })
    .returning({
      count: rateLimitBuckets.count,
      resetAt: rateLimitBuckets.resetAt,
    })

  scheduleCleanup()

  const currentCount = row?.count ?? 1
  const resetAtMs = row?.resetAt
    ? new Date(row.resetAt).getTime()
    : nextResetAt.getTime()
  const resetSeconds = Math.max(1, Math.ceil((resetAtMs - Date.now()) / 1000))

  return {
    success: currentCount <= limit,
    limit,
    remaining: Math.max(0, limit - currentCount),
    reset: Math.ceil(resetAtMs / 1000),
    resetSeconds,
  }
}

export const enforceIpRateLimit = async (
  req: NextRequest,
  {
    scope,
    limit = 60,
    windowMs = 60_000,
    errorMessage = "Too many requests. Please try again later.",
  }: {
    scope: string
    limit?: number
    windowMs?: number
    errorMessage?: string
  }
): Promise<NextResponse | null> => {
  const ip = getClientIp(req)
  const result = await consumeDbRateLimit({
    key: `${scope}:ip:${ip}`,
    limit,
    windowMs,
  })
  if (result.success) return null

  return NextResponse.json(
    { error: errorMessage },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.resetSeconds),
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": String(result.reset),
      },
    }
  )
}

export const isRateLimitedDb = async (
  key: string,
  windowMs: number,
  maxRequests: number
): Promise<boolean> => {
  const result = await consumeDbRateLimit({
    key,
    limit: maxRequests,
    windowMs,
  })
  return !result.success
}

export const isDeduplicatedDb = async (
  key: string,
  windowMs: number
): Promise<boolean> => {
  const result = await consumeDbRateLimit({
    key,
    limit: 1,
    windowMs,
  })
  return !result.success
}

export const hasDbCacheFlag = async (key: string): Promise<boolean> => {
  const safeKey = normalizeBucketKey(key)
  const [row] = await db
    .select({ key: rateLimitBuckets.key })
    .from(rateLimitBuckets)
    .where(
      and(
        eq(rateLimitBuckets.key, safeKey),
        gt(rateLimitBuckets.resetAt, new Date())
      )
    )
    .limit(1)

  return Boolean(row)
}

export const setDbCacheFlag = async (
  key: string,
  ttlMs: number
): Promise<void> => {
  const safeKey = normalizeBucketKey(key)
  const resetAt = new Date(Date.now() + ttlMs)
  await db
    .insert(rateLimitBuckets)
    .values({
      key: safeKey,
      count: 1,
      resetAt,
    })
    .onConflictDoUpdate({
      target: rateLimitBuckets.key,
      set: {
        count: 1,
        resetAt,
      },
    })
}
