import { applyFreeTierGuardrails } from "@/lib/listings/tier-guardrails"
import { db } from "@/db"
import { products, productTools, tools, productFaqs } from "@/db/schema"
import type { NewProduct } from "@/db/schema"
import { getOrCreateCategory } from "@/db/queries/categories/list"
import { getFaviconUrl, normalizeCanonicalUrl } from "@/utils/urls"
import { slugify } from "@/utils/slug"
import { and, eq, ilike, sql } from "drizzle-orm"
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

export type CreateProductInput = Omit<
  NewProduct,
  | "id"
  | "slug"
  | "status"
  | "likesCount"
  | "commentsCount"
  | "viewsCount"
  | "createdAt"
  | "updatedAt"
> & {
  category?: string
  paymentId?: string
  requireExplicitSlot?: boolean
  awaitsPayment?: boolean
  submitterEmail?: string | null
  builtWithTools?: Array<
    | string
    | {
        name: string
        toolSlug?: string
        toolId?: string
      }
  >
  faqs?: Array<{ question: string; answer: string }>
}

export const createProduct = async (data: CreateProductInput) => {
  const {
    category,
    builtWithTools: toolsToLink,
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

  const baseSlug = slugify(input.name, "product")
  const slug = `${baseSlug}-${nanoid()}`
  const normalizedWebsiteUrl = normalizeCanonicalUrl(input.websiteUrl)

  const { product, slot } = await db.transaction(async (tx) => {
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
      .insert(products)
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
        productId: created.id,
        submitterId: rest.submitterId,
        itemType: "product",
        slot: resolvedSlot,
        client: tx,
      })

      if (credit) {
        await attachListingCredit({
          credit,
          userId: input.submitterId,
          itemType: "product",
          itemId: created.id,
          client: tx,
        })
      }
    }

    return { product: created, slot: resolvedSlot }
  })

  if (toolsToLink && toolsToLink.length > 0) {
    for (const item of toolsToLink) {
      const name = (typeof item === "string" ? item : item.name).trim()
      if (!name) continue

      let toolId: string | null =
        typeof item !== "string" && item.toolId ? item.toolId : null

      if (!toolId && typeof item !== "string" && item.toolSlug) {
        const [found] = await db
          .select({ id: tools.id })
          .from(tools)
          .where(and(eq(tools.slug, item.toolSlug), eq(tools.isDeleted, false)))
          .limit(1)
        if (found) toolId = found.id
      }

      if (!toolId) {
        const [found] = await db
          .select({ id: tools.id })
          .from(tools)
          .where(and(ilike(tools.name, name), eq(tools.isDeleted, false)))
          .limit(1)
        if (found) toolId = found.id
      }

      await db
        .insert(productTools)
        .values({
          productId: product.id,
          toolId: toolId ?? null,
          name,
        })
        .onConflictDoNothing()

      if (toolId) {
        await db
          .update(tools)
          .set({ buildsCount: sql`${tools.buildsCount} + 1` })
          .where(eq(tools.id, toolId))
          .catch(() => {})
      }
    }
  }

  if (product && faqs && faqs.length > 0 && slot.tier !== "free") {
    const validFaqs = faqs
      .filter((f) => f.question?.trim() && f.answer?.trim())
      .map((f, idx) => ({
        productId: product.id,
        question: f.question.trim(),
        answer: f.answer.trim(),
        sortOrder: idx,
      }))

    if (validFaqs.length > 0) {
      await db.insert(productFaqs).values(validFaqs)
    }
  }

  return product
}
