import { cache } from "react"
import { db } from "@/db"
import { blogs, products, tools, type Blog } from "@/db/schema"
import { and, eq, inArray, isNull, ne, not, notInArray, or, sql } from "drizzle-orm"
import { recordAdminAction } from "@/db/queries/admin/audit"
import { storyOf } from "@/db/queries/blogs/story-address"
import { getStoryApprovals } from "@/db/queries/blogs/story-state"
import type { StoryListingRef } from "@/db/queries/blogs/story-source"
import {
  getStoryReviewReason,
  hasStoryText,
  isApprovedForPlan,
  isBeingWritten,
  isReleased,
  resolvePublicStatus,
  STORY_SPEC,
} from "@/lib/ai/story-spec"
import { isSeededListing } from "@/lib/catalog/seeded"
import { blogIsLive, isApprovedListing, isBlogLive } from "@/lib/catalog/visibility"
import { ADMIN_AUDIT_ACTION } from "@/constants/admin"
import {
  STORY_REVIEW_REASON,
  STORY_SEEDED_ERROR,
  type StoryReviewReason,
} from "@/constants/blog"
import type { LaunchItemType } from "@/constants/launches"
import { SUBMISSION_STATUS } from "@/constants/moderation"
import { PAID_TIERS, TIER, isPaidTier, type Tier } from "@/constants/plans"
import { countWords, hasLongQuotation } from "@/utils/blog/story-text"

interface StoryListingRow {
  id: string
  name: string
  tier: Tier
  launchDate: Date | null
  submitterId: string | null
}

export interface StorySummary {
  itemType: LaunchItemType
  itemId: string
  name: string
  tier: Tier
  launchDate: Date | null
  reason: StoryReviewReason | null
  words: number
  hasQuotation: boolean
  isLive: boolean
  isWriting: boolean
  slug: string | null
  // The updatedAt of this text, so an action can refuse a story that changed since.
  version: string | null
  canWrite: boolean
  canPublish: boolean
  canMoveToReview: boolean
  error: string | null
}

const REASON_ORDER = Object.values(STORY_REVIEW_REASON)

const describeFailure = (blog: Blog, isWriting: boolean): string | null => {
  if (isWriting || blog.generationStatus === "completed") return null
  if (!hasStoryText(blog)) return blog.generationError
  const problem = blog.generationError ?? "It was cut off."
  return `The last rewrite failed. ${problem} The earlier text is kept.`
}

export const summarizeStory = (
  itemType: LaunchItemType,
  listing: StoryListingRow,
  blog: Blog | null,
  approvedTier: string | undefined,
  now: Date = new Date()
): StorySummary => {
  const story = blog && hasStoryText(blog) ? blog : null
  const isWriting = Boolean(blog && isBeingWritten(blog, now))
  const isApproved = isApprovedForPlan(approvedTier, listing.tier)
  const canWrite = isPaidTier(listing.tier) && !isSeededListing(listing)
  return {
    itemType,
    itemId: listing.id,
    name: listing.name,
    tier: listing.tier,
    launchDate: listing.launchDate,
    reason: getStoryReviewReason(blog, listing.tier, isApproved, now),
    words: story ? countWords(story.content) : 0,
    hasQuotation: Boolean(story && hasLongQuotation(story)),
    isLive: Boolean(story && isBlogLive(story, now)),
    isWriting,
    slug: story?.slug ?? null,
    version: story?.updatedAt.toISOString() ?? null,
    canWrite,
    // A failed or cut-off rewrite leaves the earlier text whole, so it can still be published.
    canPublish: story?.status === "draft" && !isWriting && canWrite,
    canMoveToReview: Boolean(story && isReleased(story) && !isWriting),
    error: blog ? describeFailure(blog, isWriting) : null,
  }
}

// Whitespace-separated pieces also count list marks and dashes, so this many above the minimum is
// long enough whatever countWords makes of them.
const LONG_ENOUGH_PIECES = Math.ceil(
  STORY_SPEC[TIER.PREMIUM_PLUS].minWords * 1.25
)

const CODE_HTML_OR_TABLE = "```|~~~|[<|]"

// Live, finished and clearly long enough: getStoryReviewReason has nothing to say about these.
// Leaving them out here keeps every published story's text from being loaded and parsed on each
// admin page. Code, HTML and tables can hide many pieces from countWords, so those texts, like the
// ones near the minimum, are still counted exactly.
const isSettled = (now: Date) =>
  and(
    eq(blogs.generationStatus, "completed"),
    blogIsLive(now),
    sql`${blogs.content} !~ ${CODE_HTML_OR_TABLE}`,
    sql`array_length(regexp_split_to_array(${blogs.content}, '\\s+'), 1) >= ${LONG_ENOUGH_PIECES}`
  )!

const selectCandidates = (itemType: LaunchItemType, now: Date) => {
  const table = itemType === "tool" ? tools : products
  return db
    .select({
      listing: {
        id: table.id,
        name: table.name,
        tier: table.tier,
        launchDate: table.launchDate,
        submitterId: table.submitterId,
      },
      blog: blogs,
    })
    .from(table)
    .leftJoin(blogs, eq(itemType === "tool" ? blogs.toolId : blogs.productId, table.id))
    .where(
      and(
        eq(table.status, SUBMISSION_STATUS.APPROVED),
        eq(table.isDeleted, false),
        or(
          and(
            inArray(table.tier, [...PAID_TIERS]),
            or(
              isNull(blogs.id),
              inArray(blogs.status, ["draft", "scheduled"]),
              ne(blogs.generationStatus, "completed"),
              and(eq(table.tier, TIER.PREMIUM_PLUS), not(isSettled(now)))
            )
          ),
          // After a refund the listing is free but its story stays where it was.
          and(
            notInArray(table.tier, [...PAID_TIERS]),
            inArray(blogs.status, ["scheduled", "published"])
          )
        )
      )
    )
}

// A seeded listing gets no story, so a missing or unfinished one needs nobody. One that is public or
// will be stays listed, so it can be taken down.
const needsReview = ({
  listing,
  blog,
}: {
  listing: StoryListingRow
  blog: Blog | null
}): boolean => !isSeededListing(listing) || Boolean(blog && isReleased(blog))

// Shared by the admin menu count and the stories page within one request.
const loadStoriesInReview = cache(async () => {
  const now = new Date()
  const [toolRows, productRows] = await Promise.all([
    selectCandidates("tool", now),
    selectCandidates("product", now),
  ])
  const rows = [
    ...toolRows.map((row) => ({ ...row, itemType: "tool" as const })),
    ...productRows.map((row) => ({ ...row, itemType: "product" as const })),
  ].filter(needsReview)
  const approvals = await getStoryApprovals(rows.map(({ listing }) => listing.id))

  const stories = rows.flatMap((row) => {
    const approvedTier = approvals.get(row.listing.id)
    const { tier } = row.listing
    const reason = getStoryReviewReason(
      row.blog,
      tier,
      isApprovedForPlan(approvedTier, tier),
      now
    )
    return reason ? [{ ...row, approvedTier, reason }] : []
  })
  return { stories, now }
})

export const countStoriesToReview = async (): Promise<number> =>
  (await loadStoriesInReview()).stories.length

export const getStoriesToReview = async (): Promise<StorySummary[]> => {
  const { stories, now } = await loadStoriesInReview()
  return stories
    .map(({ itemType, listing, blog, approvedTier, reason }) => ({
      ...summarizeStory(itemType, listing, blog, approvedTier, now),
      reason,
    }))
    .sort(
      (a, b) =>
        REASON_ORDER.indexOf(a.reason) - REASON_ORDER.indexOf(b.reason) ||
        (a.launchDate?.getTime() ?? 0) - (b.launchDate?.getTime() ?? 0)
    )
}

type StoryActionResult =
  | { success: true; blog: Blog; listingSlug: string }
  | { success: false; status: 404 | 409; error: string }

const STORY_CHANGED = "The story changed since you opened it. Read it again first."

const refuse = (status: 404 | 409, error: string): StoryActionResult => ({
  success: false,
  status,
  error,
})

export const publishStory = async (
  { itemType, itemId }: StoryListingRef,
  { adminId, version }: { adminId: string; version: string }
): Promise<StoryActionResult> => {
  const table = itemType === "tool" ? tools : products

  return db.transaction(async (tx) => {
    const [listing] = await tx
      .select({
        slug: table.slug,
        status: table.status,
        isDeleted: table.isDeleted,
        tier: table.tier,
        launchDate: table.launchDate,
        submitterId: table.submitterId,
      })
      .from(table)
      .where(eq(table.id, itemId))
      .limit(1)
      .for("share")
    if (!listing) return refuse(404, "Listing not found.")
    if (!isApprovedListing(listing)) {
      return refuse(409, "Approve the listing before publishing its story.")
    }
    if (!isPaidTier(listing.tier)) {
      return refuse(409, "This listing's plan does not include a launch story.")
    }
    if (isSeededListing(listing)) return refuse(409, STORY_SEEDED_ERROR)

    const [blog] = await tx
      .select()
      .from(blogs)
      .where(storyOf({ itemType, itemId }))
      .limit(1)
      .for("update")
    if (!blog || !hasStoryText(blog)) {
      return refuse(409, "This listing has no story to publish yet.")
    }
    const now = new Date()
    if (blog.status !== "draft" || isBeingWritten(blog, now)) {
      return refuse(409, "Only a finished draft can be published.")
    }
    if (blog.updatedAt.getTime() !== new Date(version).getTime()) {
      return refuse(409, STORY_CHANGED)
    }

    const [published] = await tx
      .update(blogs)
      .set({
        status: resolvePublicStatus(listing.launchDate, now),
        // Settles a failed or cut-off rewrite: the text that was read is the one that counts.
        generationStatus: "completed",
        generationError: null,
        // The listing's date, not the draft's: a paid week change never touches drafts.
        publishedAt: listing.launchDate ?? blog.publishedAt ?? now,
        updatedAt: now,
      })
      .where(eq(blogs.id, blog.id))
      .returning()

    await recordAdminAction(
      {
        adminId,
        action: ADMIN_AUDIT_ACTION.BLOG_PUBLISHED,
        targetType: itemType,
        targetId: itemId,
        metadata: {
          tier: listing.tier,
          blogSlug: blog.slug,
          words: countWords(blog.content),
        },
      },
      tx
    )
    return { success: true, blog: published, listingSlug: listing.slug }
  })
}

// Takes a story off the site, or out of the queue for its launch date, until someone publishes it
// again. It works whatever became of the listing, so a refunded one can be taken down too.
export const moveStoryToReview = async (
  { itemType, itemId }: StoryListingRef,
  { adminId, version }: { adminId: string; version: string }
): Promise<StoryActionResult> => {
  const table = itemType === "tool" ? tools : products

  return db.transaction(async (tx) => {
    const [listing] = await tx
      .select({ slug: table.slug, tier: table.tier })
      .from(table)
      .where(eq(table.id, itemId))
      .limit(1)
      .for("share")
    if (!listing) return refuse(404, "Listing not found.")

    const [blog] = await tx
      .select()
      .from(blogs)
      .where(storyOf({ itemType, itemId }))
      .limit(1)
      .for("update")
    const now = new Date()
    if (!blog || !isReleased(blog)) {
      return refuse(409, "Only a live or scheduled story can go back to review.")
    }
    if (isBeingWritten(blog, now)) {
      return refuse(409, "This story is being written. Try again in a few minutes.")
    }
    if (blog.updatedAt.getTime() !== new Date(version).getTime()) {
      return refuse(409, STORY_CHANGED)
    }

    const [held] = await tx
      .update(blogs)
      .set({ status: "draft", updatedAt: now })
      .where(eq(blogs.id, blog.id))
      .returning()

    await recordAdminAction(
      {
        adminId,
        action: ADMIN_AUDIT_ACTION.BLOG_HELD,
        targetType: itemType,
        targetId: itemId,
        metadata: {
          tier: listing.tier,
          blogSlug: blog.slug,
          wasLive: isBlogLive(blog, now),
        },
      },
      tx
    )
    return { success: true, blog: held, listingSlug: listing.slug }
  })
}
