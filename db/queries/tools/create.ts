import { applyFreeTierGuardrails } from "@/lib/listings/tier-guardrails"
import { db } from "@/db"
import { tools, toolFaqs } from "@/db/schema"
import type { NewTool } from "@/db/schema"
import { getOrCreateCategory } from "@/db/queries/categories/list"
import { getFaviconUrl, normalizeCanonicalUrl } from "@/utils/urls"
import { slugify } from "@/utils/slug"
import { sql } from "drizzle-orm"
import {
  resolveAndValidateLaunchSlot,
  recordLaunchEntry,
} from "@/db/queries/launches/book"
import {
  DuplicateListingUrlError,
  findActiveListingByUrl,
} from "@/db/queries/listings/check-url"
import {
  attachListingCredit,
  lockListingCredit,
} from "@/db/queries/payments/listing-credit"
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
  requireExplicitSlot?: boolean
  awaitsPayment?: boolean
  category?: string
  faqs?: Array<{ question: string; answer: string }>
}

export const createTool = async (data: CreateToolInput) => {
  const {
    category,
    faqs,
    paymentId,
    requireExplicitSlot,
    awaitsPayment,
    submitterEmail,
    ...input
  } = data

  let categoryId = input.categoryId
  if (!categoryId && category && category.trim()) {
    categoryId = await getOrCreateCategory(category)
  }

  const baseSlug = slugify(input.name, "tool")
  const slug = `${baseSlug}-${nanoid()}`
  const normalizedWebsiteUrl = normalizeCanonicalUrl(input.websiteUrl)

  const { tool, slot } = await db.transaction(async (tx) => {
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(hashtext(${`listing_url:${normalizedWebsiteUrl}`}))`
    )

    const existing = await findActiveListingByUrl(input.websiteUrl, {
      currentUserId: input.submitterId,
      currentUserEmail: submitterEmail,
      client: tx,
    })
    if (existing.exists && existing.listing) {
      throw new DuplicateListingUrlError(existing.listing)
    }

    const credit = await lockListingCredit({
      paymentId,
      userId: input.submitterId,
      client: tx,
    })

    const resolvedSlot = await resolveAndValidateLaunchSlot({
      submitterId: input.submitterId,
      launchYear: input.launchYear ?? undefined,
      launchWeek: input.launchWeek ?? undefined,
      tier: credit?.tier ?? input.tier ?? undefined,
      requireExplicitSlot,
      awaitsPayment,
      client: tx,
    })

    const rest = applyFreeTierGuardrails(input, resolvedSlot.tier)
    const logoUrl = rest.logoUrl?.trim() || getFaviconUrl(rest.websiteUrl)

    const [created] = await tx
      .insert(tools)
      .values({
        ...rest,
        normalizedWebsiteUrl,
        tier: resolvedSlot.tier,
        launchYear: resolvedSlot.launchYear,
        launchWeek: resolvedSlot.launchWeek,
        launchDate: resolvedSlot.startDate,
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
        slot: resolvedSlot,
        client: tx,
      })

      if (credit) {
        await attachListingCredit({
          credit,
          userId: input.submitterId,
          itemType: "tool",
          itemId: created.id,
          client: tx,
        })
      }
    }

    return { tool: created, slot: resolvedSlot }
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
