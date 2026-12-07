import { db } from "@/db"
import { urlAiCache, type ExtractedAiData } from "@/db/schema"
import { inArray, sql } from "drizzle-orm"

export const buildUrlCacheCandidates = (normalizedUrl: string): string[] => {
  const baseVariants = normalizedUrl.endsWith("/")
    ? [normalizedUrl, normalizedUrl.slice(0, -1)]
    : [normalizedUrl, `${normalizedUrl}/`]

  const candidates = new Set<string>(baseVariants)
  for (const variant of baseVariants) {
    if (variant.startsWith("https://") && !variant.startsWith("https://www.")) {
      candidates.add(`https://www.${variant.slice("https://".length)}`)
    }
  }

  return Array.from(candidates)
}

export const getCachedUrlAiData = async (
  normalizedUrl: string
): Promise<ExtractedAiData | null> => {
  const candidates = buildUrlCacheCandidates(normalizedUrl)

  const rows = await db
    .select({
      extractedData: urlAiCache.extractedData,
    })
    .from(urlAiCache)
    .where(inArray(urlAiCache.normalizedUrl, candidates))
    .limit(1)

  if (rows.length === 0) return null
  return rows[0].extractedData
}

export const upsertUrlAiCache = async ({
  normalizedUrl,
  extractedData,
  userId,
}: {
  normalizedUrl: string
  extractedData: ExtractedAiData
  userId?: string
}): Promise<void> => {
  await db
    .insert(urlAiCache)
    .values({
      normalizedUrl,
      extractedData,
      userId: userId || null,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: urlAiCache.normalizedUrl,
      set: {
        extractedData,
        userId: userId || sql`${urlAiCache.userId}`,
        updatedAt: new Date(),
      },
    })
}
