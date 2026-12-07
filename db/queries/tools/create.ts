import { applyFreeTierGuardrails } from "@/lib/listings/tier-guardrails"
import { db } from "@/db"
import { tools, toolFaqs, payments } from "@/db/schema"
import type { NewTool } from "@/db/schema"
import { getOrCreateCategory } from "@/db/queries/categories/list"
import { getFaviconUrl, normalizeCanonicalUrl } from "@/utils/urls"
import { slugify } from "@/utils/slug"
import { and, eq, isNull, sql } from "drizzle-orm"
import {
  resolveAndValidateLaunchSlot,
  recordLaunchEntry,
} from "@/db/queries/launches/book"
import {
  DuplicateListingUrlError,
  findActiveListingByUrl,
} from "@/db/queries/listings/check-url"
import type { Tier } from "@/constants/plans"
import { randomBytes } from "crypto"

const nanoid = (len = 6) =>
  randomBytes(Math.ceil(len / 2))
    .toString("hex")
    .slice(0, len)

export type CreateToolInput = Omit<
  NewTool,
  | "id"
  | "slug"
  | "status"
  | "upvotesCount"
  | "buildsCount"
  | "commentsCount"
  | "viewsCount"
  | "createdAt"
  | "updatedAt"
  | "submitterId"
> & {
  submitterId: string
  submitterEmail?: string | null
  paymentId?: string
  category?: string
  faqs?: Array<{ question: string; answer: string }>
}

export const createTool = async (data: CreateToolInput) => {
  const { category, faqs, paymentId, submitterEmail, ...input } = data

  let resolvedTier = input.tier
  let validPaymentId: string | null = null

  if (paymentId && input.submitterId) {
    const [payment] = await db
      .select({
        id: payments.id,
        tier: payments.tier,
      })
      .from(payments)
      .where(
        and(
          eq(payments.id, paymentId),
          eq(payments.userId, input.submitterId),
          eq(payments.status, "succeeded"),
          eq(payments.paymentType, "listing"),
          isNull(payments.toolId),
          isNull(payments.productId)
        )
      )
      .limit(1)

    if (payment?.tier) {
      resolvedTier = payment.tier as Tier
      validPaymentId = payment.id
    }
  }

  const slot = await resolveAndValidateLaunchSlot({
    launchYear: input.launchYear ?? undefined,
    launchWeek: input.launchWeek ?? undefined,
    tier: resolvedTier ?? undefined,
  })

  const rest = applyFreeTierGuardrails(input, slot.tier)

  let categoryId = rest.categoryId
  if (!categoryId && category && category.trim()) {
    categoryId = await getOrCreateCategory(category)
  }

  const baseSlug = slugify(rest.name, "tool")
  const slug = `${baseSlug}-${nanoid()}`

  const logoUrl = rest.logoUrl?.trim() || getFaviconUrl(rest.websiteUrl)
  const normalizedWebsiteUrl = normalizeCanonicalUrl(rest.websiteUrl)

  const tool = await db.transaction(async (tx) => {
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(hashtext(${`listing_url:${normalizedWebsiteUrl}`}))`
    )

    const existing = await findActiveListingByUrl(rest.websiteUrl, {
      currentUserId: rest.submitterId,
      currentUserEmail: submitterEmail,
      client: tx,
    })
    if (existing.exists && existing.listing) {
      throw new DuplicateListingUrlError(existing.listing)
    }

    const [created] = await tx
      .insert(tools)
      .values({
        ...rest,
        normalizedWebsiteUrl,
        tier: slot.tier,
        launchYear: slot.launchYear,
        launchWeek: slot.launchWeek,
        launchDate: slot.startDate,
        logoUrl,
        categoryId,
        slug,
        status: "pending",
      })
      .returning()

    if (created) {
      await recordLaunchEntry({
        toolId: created.id,
        submitterId: rest.submitterId,
        itemType: "tool",
        slot,
        client: tx,
      })

      if (validPaymentId) {
        await tx
          .update(payments)
          .set({
            toolId: created.id,
            updatedAt: new Date(),
          })
          .where(eq(payments.id, validPaymentId))
      }
    }

    return created
  })

  if (tool && faqs && faqs.length > 0 && slot.tier !== "free") {
    const validFaqs = faqs
      .filter((f) => f.question?.trim() && f.answer?.trim())
      .map((f, idx) => ({
        toolId: tool.id,
        question: f.question.trim(),
        answer: f.answer.trim(),
        sortOrder: idx,
      }))

    if (validFaqs.length > 0) {
      await db.insert(toolFaqs).values(validFaqs)
    }
  }

  return tool
}
