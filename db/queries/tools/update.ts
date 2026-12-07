import { db } from "@/db"
import { tools, toolFaqs, type NewTool, type Tool } from "@/db/schema"
import { getOrCreateCategory } from "@/db/queries/categories/list"
import { getFaviconUrl, normalizeCanonicalUrl } from "@/utils/urls"
import { eq, and, sql } from "drizzle-orm"
import { isPaidTier } from "@/constants/plans"
import { applyFreeTierGuardrails } from "@/lib/listings/tier-guardrails"
import {
  DuplicateListingUrlError,
  findActiveListingByUrl,
} from "@/db/queries/listings/check-url"
import type { SubmitToolInput } from "@/lib/validation/tool"

export const findOwnedTool = async (slug: string, userId: string) => {
  const [existing] = await db
    .select()
    .from(tools)
    .where(
      and(
        eq(tools.slug, slug),
        eq(tools.submitterId, userId),
        eq(tools.isDeleted, false)
      )
    )
    .limit(1)

  if (!existing) {
    throw new Error("Tool not found or you are not authorized to edit it.")
  }
  return existing
}

export const applyToolUpdate = async (
  existing: Tool,
  input: Partial<SubmitToolInput>
) => {
  const data = applyFreeTierGuardrails(input, existing.tier)
  const { category, faqs: requestedFaqs, tags, platforms, ...rest } = data
  const faqs = isPaidTier(existing.tier) ? requestedFaqs : undefined

  let categoryId = existing.categoryId
  if (category !== undefined && category && category.trim()) {
    categoryId = await getOrCreateCategory(category)
  }

  let logoUrl = rest.logoUrl ?? existing.logoUrl
  if (!logoUrl && rest.websiteUrl) {
    logoUrl = getFaviconUrl(rest.websiteUrl)
  }

  const updatedFields: Partial<NewTool> = {
    updatedAt: new Date(),
  }

  if (rest.name !== undefined) updatedFields.name = rest.name.trim()
  if (rest.tagline !== undefined) updatedFields.tagline = rest.tagline.trim()
  if (rest.description !== undefined)
    updatedFields.description = rest.description.trim()
  if (rest.problemStatement !== undefined)
    updatedFields.problemStatement = rest.problemStatement?.trim() || null
  if (rest.solution !== undefined)
    updatedFields.solution = rest.solution?.trim() || null
  if (rest.uniqueValue !== undefined)
    updatedFields.uniqueValue = rest.uniqueValue?.trim() || null
  if (rest.websiteUrl !== undefined) {
    const trimmedUrl = rest.websiteUrl.trim()
    updatedFields.websiteUrl = trimmedUrl
    updatedFields.normalizedWebsiteUrl = normalizeCanonicalUrl(trimmedUrl)
  }
  if (logoUrl !== undefined) updatedFields.logoUrl = logoUrl
  if (rest.githubUrl !== undefined)
    updatedFields.githubUrl = rest.githubUrl?.trim() || null
  if (rest.twitterUrl !== undefined)
    updatedFields.twitterUrl = rest.twitterUrl?.trim() || null
  if (rest.linkedinUrl !== undefined)
    updatedFields.linkedinUrl = rest.linkedinUrl?.trim() || null
  if (rest.discordUrl !== undefined)
    updatedFields.discordUrl = rest.discordUrl?.trim() || null
  if (rest.appStoreUrl !== undefined)
    updatedFields.appStoreUrl = rest.appStoreUrl?.trim() || null
  if (rest.playStoreUrl !== undefined)
    updatedFields.playStoreUrl = rest.playStoreUrl?.trim() || null
  if (rest.chromeExtensionUrl !== undefined)
    updatedFields.chromeExtensionUrl = rest.chromeExtensionUrl?.trim() || null
  if (rest.demoVideoUrl !== undefined)
    updatedFields.demoVideoUrl = rest.demoVideoUrl?.trim() || null
  if (rest.useCases !== undefined)
    updatedFields.useCases = rest.useCases?.trim() || null
  if (rest.keywords !== undefined)
    updatedFields.keywords = rest.keywords?.trim() || null
  if (rest.targetAudience !== undefined)
    updatedFields.targetAudience = rest.targetAudience?.trim() || null
  if (rest.metaTitle !== undefined)
    updatedFields.metaTitle = rest.metaTitle?.trim() || null
  if (rest.metaDescription !== undefined)
    updatedFields.metaDescription = rest.metaDescription?.trim() || null
  if (rest.aiContext !== undefined)
    updatedFields.aiContext = rest.aiContext?.trim() || null
  if (rest.geoTarget !== undefined)
    updatedFields.geoTarget = rest.geoTarget?.trim() || null
  if (rest.asoCategory !== undefined)
    updatedFields.asoCategory = rest.asoCategory?.trim() || null
  if (rest.images !== undefined) updatedFields.images = rest.images
  if (rest.pricing !== undefined) updatedFields.pricing = rest.pricing
  if (tags !== undefined) {
    updatedFields.tags = Array.isArray(tags)
      ? tags
      : typeof tags === "string"
        ? (tags as string)
            .split(",")
            .map((t: string) => t.trim())
            .filter(Boolean)
        : []
  }
  if (platforms !== undefined)
    updatedFields.platforms = platforms as NewTool["platforms"]
  if (category !== undefined) updatedFields.categoryId = categoryId

  const updated = await db.transaction(async (tx) => {
    if (updatedFields.normalizedWebsiteUrl && updatedFields.websiteUrl) {
      await tx.execute(
        sql`SELECT pg_advisory_xact_lock(hashtext(${`listing_url:${updatedFields.normalizedWebsiteUrl}`}))`
      )
      const conflict = await findActiveListingByUrl(updatedFields.websiteUrl, {
        currentUserId: existing.submitterId,
        excludeId: existing.id,
        excludeItemType: "tool",
        client: tx,
      })
      if (conflict.exists && conflict.listing) {
        throw new DuplicateListingUrlError(conflict.listing)
      }
    }

    const [row] = await tx
      .update(tools)
      .set(updatedFields)
      .where(eq(tools.id, existing.id))
      .returning()

    return row
  })

  if (Array.isArray(faqs)) {
    await db.delete(toolFaqs).where(eq(toolFaqs.toolId, existing.id))
    if (faqs.length > 0) {
      await db.insert(toolFaqs).values(
        faqs.map((faq, index) => ({
          toolId: existing.id,
          question: faq.question.trim(),
          answer: faq.answer.trim(),
          sortOrder: index,
        }))
      )
    }
  }

  return updated
}
