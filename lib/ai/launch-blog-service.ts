import { STORY_SEEDED_ERROR, STORY_TIME_BUDGET_MS } from "@/constants/blog"
import { isPaidTier } from "@/constants/plans"
import type { Blog } from "@/db/schema"
import {
  getStorySource,
  type StoryListingRef,
} from "@/db/queries/blogs/story-source"
import { failStory, saveStory, startStory } from "@/db/queries/blogs/story-state"
import { generateLaunchBlog } from "@/lib/ai/blog-generator"
import { STORY_SPEC } from "@/lib/ai/story-spec"
import { isSeededListing } from "@/lib/catalog/seeded"

export interface GenerateBlogOptions extends StoryListingRef {
  forceRegenerate?: boolean
  // Defaults to what fits after a response. Callers with an open request can allow more.
  timeBudgetMs?: number
}

export interface GenerateBlogResult {
  success: boolean
  blog?: Blog
  listingSlug?: string
  error?: string
}

const toMessage = (error: unknown) =>
  error instanceof Error ? error.message : "The story could not be written."

// Writes the launch story of a paid listing. The row is claimed before the model is called, so a
// run that Cloudflare cuts off stays visible in the admin review list and can be started again.
export const generateAndSaveLaunchBlog = async ({
  itemType,
  itemId,
  forceRegenerate = false,
  timeBudgetMs = STORY_TIME_BUDGET_MS.BACKGROUND,
}: GenerateBlogOptions): Promise<GenerateBlogResult> => {
  const signal = AbortSignal.timeout(timeBudgetMs)
  const ref = { itemType, itemId }

  try {
    const source = await getStorySource(ref)
    if (!source) {
      return { success: false, error: `No ${itemType} with id ${itemId}.` }
    }

    const { item, listing } = source
    const { tier, slug: listingSlug } = listing
    if (!isPaidTier(tier)) {
      return {
        success: false,
        error: `The "${tier}" plan does not include a launch story.`,
      }
    }
    if (isSeededListing(listing)) return { success: false, error: STORY_SEEDED_ERROR }

    const start = await startStory(ref, { ...listing, tier }, { force: forceRegenerate })
    if (start.outcome === "busy") {
      return {
        success: false,
        error: "This story is already being written. Try again in a few minutes.",
      }
    }
    if (start.outcome === "archived") {
      return { success: false, error: "This story was archived with its listing." }
    }
    if (start.outcome === "keep") {
      return { success: true, blog: start.blog, listingSlug }
    }

    try {
      const story = await generateLaunchBlog(item, { spec: STORY_SPEC[tier], signal })
      const blog = await saveStory(ref, start.blog, story)
      if (!blog) throw new Error("The story or its listing changed while it was written.")
      return { success: true, blog, listingSlug }
    } catch (error) {
      console.error(`[Launch story] ${itemType} ${itemId} failed:`, error)
      await failStory(ref, start.blog.id, toMessage(error))
      return { success: false, error: toMessage(error) }
    }
  } catch (error) {
    console.error(`[Launch story] ${itemType} ${itemId} could not start:`, error)
    return { success: false, error: toMessage(error) }
  }
}
