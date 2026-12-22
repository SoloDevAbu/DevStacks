import { cache } from "react"
import { db } from "@/db"
import { blogs, products, tools, type Blog } from "@/db/schema"
import { and, eq, inArray, isNull, ne, or } from "drizzle-orm"
import { recordAdminAction } from "@/db/queries/admin/audit"
import {
  getApprovedStoryItemIds,
  storyOf,
} from "@/db/queries/blogs/story-state"
import type { StoryListingRef } from "@/db/queries/blogs/story-source"
import {
  getStoryReviewReason,
  hasStoryText,
  isBeingWritten,
  resolvePublicStatus,
} from "@/lib/ai/story-spec"
import { isApprovedListing, isBlogLive } from "@/lib/catalog/visibility"
import { ADMIN_AUDIT_ACTION } from "@/constants/admin"
import { STORY_REVIEW_REASON, type StoryReviewReason } from "@/constants/blog"
import type { LaunchItemType } from "@/constants/launches"
import { SUBMISSION_STATUS } from "@/constants/moderation"
import { PAID_TIERS, TIER, isPaidTier, type PaidTier } from "@/constants/plans"
import { countWords } from "@/utils/blog/story-text"

interface StoryListingRow {
  id: string
  name: string
  tier: string
  launchDate: Date | null
}

export interface StorySummary {
  itemType: LaunchItemType
  itemId: string
  name: string
  tier: PaidTier
  launchDate: Date | null
  reason: StoryReviewReason | null
  words: number
  isLive: boolean
  isWriting: boolean
  slug: string | null
  // The updatedAt of this text, so publishing can refuse a story that changed since.
  version: string | null
  canPublish: boolean
  error: string | null
}

const REASON_ORDER = Object.values(STORY_REVIEW_REASON)

export const summarizeStory = (
  itemType: LaunchItemType,
  listing: StoryListingRow & { tier: PaidTier },
  blog: Blog | null,
  isApproved: boolean,
  now: Date = new Date()
): StorySummary => {
  const story = blog && hasStoryText(blog) ? blog : null
  return {
    itemType,
    itemId: listing.id,
    name: listing.name,
    tier: listing.tier,
    launchDate: listing.launchDate,
    reason: getStoryReviewReason(blog, listing.tier, isApproved, now),
    words: story ? countWords(story.content) : 0,
    isLive: Boolean(story && isBlogLive(story, now)),
    isWriting: Boolean(blog && isBeingWritten(blog, now)),
    slug: story?.slug ?? null,
    version: story?.updatedAt.toISOString() ?? null,
    canPublish: story?.status === "draft" && story.generationStatus === "completed",
    error: blog?.generationStatus === "failed" ? blog.generationError : null,
  }
}

const selectCandidates = (itemType: LaunchItemType) => {
  const table = itemType === "tool" ? tools : products
  return db
    .select({
      listing: {
        id: table.id,
        name: table.name,
        tier: table.tier,
        launchDate: table.launchDate,
      },
      blog: blogs,
    })
    .from(table)
    .leftJoin(blogs, eq(itemType === "tool" ? blogs.toolId : blogs.productId, table.id))
    .where(
      and(
        eq(table.status, SUBMISSION_STATUS.APPROVED),
        eq(table.isDeleted, false),
        inArray(table.tier, [...PAID_TIERS]),
        or(
          isNull(blogs.id),
          eq(blogs.status, "draft"),
          ne(blogs.generationStatus, "completed"),
          eq(table.tier, TIER.PREMIUM_PLUS)
        )
      )
    )
}

// Shared by the admin menu count and the page itself within one request.
export const getStoriesToReview = cache(async (): Promise<StorySummary[]> => {
  const [toolRows, productRows] = await Promise.all([
    selectCandidates("tool"),
    selectCandidates("product"),
  ])
  const rows = [
    ...toolRows.map((row) => ({ ...row, itemType: "tool" as const })),
    ...productRows.map((row) => ({ ...row, itemType: "product" as const })),
  ]
  const approved = await getApprovedStoryItemIds(rows.map(({ listing }) => listing.id))
  const now = new Date()

  return rows
    .flatMap(({ itemType, listing, blog }) => {
      const { tier } = listing
      if (!isPaidTier(tier)) return []
      const summary = summarizeStory(
        itemType,
        { ...listing, tier },
        blog,
        approved.has(listing.id),
        now
      )
      return summary.reason ? [{ ...summary, reason: summary.reason }] : []
    })
    .sort(
      (a, b) =>
        REASON_ORDER.indexOf(a.reason) - REASON_ORDER.indexOf(b.reason) ||
        (a.launchDate?.getTime() ?? 0) - (b.launchDate?.getTime() ?? 0)
    )
})

type PublishResult =
  | { success: true; blog: Blog; listingSlug: string }
  | { success: false; status: 404 | 409; error: string }

const refuse = (status: 404 | 409, error: string): PublishResult => ({
  success: false,
  status,
  error,
})

export const publishStory = async (
  { itemType, itemId }: StoryListingRef,
  { adminId, version }: { adminId: string; version: string }
): Promise<PublishResult> => {
  const table = itemType === "tool" ? tools : products

  return db.transaction(async (tx) => {
    const [listing] = await tx
      .select({
        slug: table.slug,
        status: table.status,
        isDeleted: table.isDeleted,
        tier: table.tier,
        launchDate: table.launchDate,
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

    const [blog] = await tx
      .select()
      .from(blogs)
      .where(storyOf({ itemType, itemId }))
      .limit(1)
      .for("update")
    if (!blog || !hasStoryText(blog)) {
      return refuse(409, "This listing has no story to publish yet.")
    }
    if (blog.status !== "draft" || blog.generationStatus !== "completed") {
      return refuse(409, "Only a finished draft can be published.")
    }
    if (blog.updatedAt.getTime() !== new Date(version).getTime()) {
      return refuse(409, "The story changed since you opened it. Read it again first.")
    }

    const now = new Date()
    const [published] = await tx
      .update(blogs)
      .set({
        status: resolvePublicStatus(listing.launchDate, now),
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
