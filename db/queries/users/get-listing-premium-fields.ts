import { and, asc, eq } from "drizzle-orm"
import { db } from "@/db"
import { productFaqs, products, toolFaqs, tools } from "@/db/schema"
import { getPendingRevision } from "@/db/queries/revisions"
import type { LaunchItemType } from "@/constants/launches"
import type { ListingPremiumFields } from "@/utils/submit/premium-fields"

const findListing = async (
  itemType: LaunchItemType,
  slug: string,
  userId: string
) => {
  const table = itemType === "tool" ? tools : products
  const [listing] = await db
    .select({
      id: table.id,
      tier: table.tier,
      metaTitle: table.metaTitle,
      metaDescription: table.metaDescription,
      aiContext: table.aiContext,
      geoTarget: table.geoTarget,
      asoCategory: table.asoCategory,
      keywords: table.keywords,
      images: table.images,
    })
    .from(table)
    .where(
      and(
        eq(table.slug, slug),
        eq(table.submitterId, userId),
        eq(table.isDeleted, false)
      )
    )
    .limit(1)
  return listing
}

const findFaqs = (itemType: LaunchItemType, itemId: string) => {
  const table = itemType === "tool" ? toolFaqs : productFaqs
  const owner = itemType === "tool" ? toolFaqs.toolId : productFaqs.productId
  return db
    .select({ question: table.question, answer: table.answer })
    .from(table)
    .where(eq(owner, itemId))
    .orderBy(asc(table.sortOrder))
}

// The paid-only fields as the maker last left them: an edit still waiting for review counts too.
export const getListingPremiumFields = async (
  itemType: LaunchItemType,
  slug: string,
  userId: string
): Promise<ListingPremiumFields | null> => {
  const listing = await findListing(itemType, slug, userId)
  if (!listing) return null

  const { id, ...fields } = listing
  const [faqs, revision] = await Promise.all([
    findFaqs(itemType, id),
    getPendingRevision({ itemType, itemId: id }),
  ])
  const edited = (revision?.payload ?? {}) as ListingPremiumFields

  return {
    tier: fields.tier,
    metaTitle: edited.metaTitle ?? fields.metaTitle,
    metaDescription: edited.metaDescription ?? fields.metaDescription,
    aiContext: edited.aiContext ?? fields.aiContext,
    geoTarget: edited.geoTarget ?? fields.geoTarget,
    asoCategory: edited.asoCategory ?? fields.asoCategory,
    keywords: edited.keywords ?? fields.keywords,
    images: edited.images ?? fields.images ?? [],
    faqs: edited.faqs ?? faqs,
  }
}
