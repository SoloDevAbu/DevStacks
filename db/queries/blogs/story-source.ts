import { db } from "@/db"
import {
  categories,
  productFaqs,
  productTools,
  products,
  toolFaqs,
  tools,
} from "@/db/schema"
import { eq } from "drizzle-orm"
import type { LaunchItemType } from "@/constants/launches"
import type { LaunchItemData } from "@/lib/ai/story-prompt"

export interface StoryListingRef {
  itemType: LaunchItemType
  itemId: string
}

const getFaqs = ({ itemType, itemId }: StoryListingRef) =>
  itemType === "tool"
    ? db
        .select({ question: toolFaqs.question, answer: toolFaqs.answer })
        .from(toolFaqs)
        .where(eq(toolFaqs.toolId, itemId))
    : db
        .select({ question: productFaqs.question, answer: productFaqs.answer })
        .from(productFaqs)
        .where(eq(productFaqs.productId, itemId))

const getCategoryName = async (categoryId: string | null) => {
  if (!categoryId) return null
  const [category] = await db
    .select({ name: categories.name })
    .from(categories)
    .where(eq(categories.id, categoryId))
    .limit(1)
  return category?.name ?? null
}

const getBuiltWithNames = async ({ itemType, itemId }: StoryListingRef) => {
  if (itemType === "tool") return []
  const rows = await db
    .select({ name: productTools.name })
    .from(productTools)
    .where(eq(productTools.productId, itemId))
  return rows.map(({ name }) => name)
}

export const getStorySource = async (ref: StoryListingRef) => {
  const table = ref.itemType === "tool" ? tools : products
  const [row] = await db
    .select({ listing: table })
    .from(table)
    .where(eq(table.id, ref.itemId))
    .limit(1)
  if (!row) return null
  const { listing } = row

  const [categoryName, faqs, builtWithTools] = await Promise.all([
    getCategoryName(listing.categoryId),
    getFaqs(ref),
    getBuiltWithNames(ref),
  ])

  const item: LaunchItemData = {
    ...listing,
    itemType: ref.itemType,
    categoryName,
    faqs,
    builtWithTools,
  }
  return { item, listing }
}
