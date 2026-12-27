import { and, eq, ne, sql } from "drizzle-orm"
import { db } from "@/db"
import { blogs } from "@/db/schema"
import type { StoryListingRef } from "@/db/queries/blogs/story-source"
import { blogIsLive } from "@/lib/catalog/visibility"
import { BLOG_PLACEHOLDER_CONTENT } from "@/constants/blog"

export const storyOf = ({ itemType, itemId }: StoryListingRef) =>
  itemType === "tool" ? eq(blogs.toolId, itemId) : eq(blogs.productId, itemId)

export const getStoryAddress = async (ref: StoryListingRef) => {
  const [story] = await db
    .select({
      slug: blogs.slug,
      isLive: sql<boolean>`coalesce(${blogIsLive()}, false)`,
    })
    .from(blogs)
    .where(and(storyOf(ref), ne(blogs.content, BLOG_PLACEHOLDER_CONTENT)))
    .limit(1)
  return story ?? null
}
