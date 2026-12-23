import { db } from "@/db"
import { adminAuditLog, blogs, products, tools, type Blog } from "@/db/schema"
import { and, asc, eq, inArray, ne, sql } from "drizzle-orm"
import type { DbClient } from "@/db/queries/listings/check-url"
import type { StoryListingRef } from "@/db/queries/blogs/story-source"
import type { GeneratedBlogData } from "@/lib/ai/blog-generator"
import {
  hasStoryText,
  isApprovedForPlan,
  isBeingWritten,
  resolveAutomaticStep,
  resolveStoryStatus,
  STORY_SPEC,
} from "@/lib/ai/story-spec"
import { isBlogLive } from "@/lib/catalog/visibility"
import { resolveUniqueBlogSlug } from "@/db/queries/blogs"
import { ADMIN_AUDIT_ACTION } from "@/constants/admin"
import { BLOG_PLACEHOLDER_CONTENT } from "@/constants/blog"
import { SUBMISSION_STATUS } from "@/constants/moderation"
import { isPaidTier, type PaidTier } from "@/constants/plans"
import { SITE_CONFIG } from "@/constants/site"
import { slugify } from "@/utils/slug"

export const storyOf = ({ itemType, itemId }: StoryListingRef) =>
  itemType === "tool" ? eq(blogs.toolId, itemId) : eq(blogs.productId, itemId)

export const getStoryAddress = async (ref: StoryListingRef) => {
  const [story] = await db.select().from(blogs).where(storyOf(ref)).limit(1)
  return story && hasStoryText(story)
    ? { slug: story.slug, isLive: isBlogLive(story) }
    : null
}

// The blogs table has no approval column, so the action log is the record of who approved a story
// and under which plan. It separates one from a story that was scheduled without a review. Moving
// a story back to review ends its approval.
export const getStoryApprovals = async (
  itemIds: string[],
  client: DbClient = db
): Promise<Map<string, string>> => {
  if (itemIds.length === 0) return new Map()
  const rows = await client
    .select({
      itemId: adminAuditLog.targetId,
      action: adminAuditLog.action,
      tier: sql<string>`${adminAuditLog.metadata}->>'tier'`,
    })
    .from(adminAuditLog)
    .where(
      and(
        inArray(adminAuditLog.action, [
          ADMIN_AUDIT_ACTION.BLOG_PUBLISHED,
          ADMIN_AUDIT_ACTION.BLOG_HELD,
        ]),
        inArray(adminAuditLog.targetId, itemIds)
      )
    )
    .orderBy(asc(adminAuditLog.createdAt))

  const approvals = new Map<string, string>()
  rows.forEach(({ itemId, action, tier }) =>
    action === ADMIN_AUDIT_ACTION.BLOG_PUBLISHED
      ? approvals.set(itemId, tier)
      : approvals.delete(itemId)
  )
  return approvals
}

type StoryStart =
  | { outcome: "write"; blog: Blog }
  | { outcome: "keep"; blog: Blog }
  | { outcome: "busy" }
  | { outcome: "archived" }

interface StoryListing {
  name: string
  tagline: string
  images: string[]
  submitterId: string | null
  launchDate: Date | null
  tier: PaidTier
}

// Decides what happens to the listing's story and claims it in one step, so an approval and a
// payment arriving together cannot both start writing.
export const startStory = async (
  ref: StoryListingRef,
  listing: StoryListing,
  { force }: { force: boolean }
): Promise<StoryStart> => {
  const placeholderSlug = await resolveUniqueBlogSlug(
    `${slugify(listing.name, "blog")}-generating`
  )

  return db.transaction(async (tx) => {
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(hashtext(${`launch_story:${ref.itemId}`}))`
    )
    const [existing] = await tx.select().from(blogs).where(storyOf(ref)).limit(1)
    const now = new Date()

    if (!existing) {
      const [blog] = await tx
        .insert(blogs)
        .values({
          slug: placeholderSlug,
          title: `${listing.name}: ${listing.tagline}`,
          metaTitle: `${listing.name}: ${listing.tagline} | ${SITE_CONFIG.name}`,
          metaDescription: listing.tagline,
          excerpt: listing.tagline,
          content: BLOG_PLACEHOLDER_CONTENT,
          coverImageUrl: listing.images[0] ?? null,
          itemType: ref.itemType,
          toolId: ref.itemType === "tool" ? ref.itemId : null,
          productId: ref.itemType === "product" ? ref.itemId : null,
          submitterId: listing.submitterId,
          status: "draft",
          generationStatus: "generating",
          publishedAt: listing.launchDate,
        })
        .returning()
      return { outcome: "write", blog }
    }

    if (existing.status === "archived") return { outcome: "archived" }
    if (isBeingWritten(existing, now)) return { outcome: "busy" }

    if (!force) {
      const approvals = await getStoryApprovals([ref.itemId], tx)
      const step = resolveAutomaticStep(
        existing,
        listing.tier,
        isApprovedForPlan(approvals.get(ref.itemId), listing.tier),
        now
      )
      if (step === "keep") return { outcome: "keep", blog: existing }
      if (step === "hold") {
        const [blog] = await tx
          .update(blogs)
          .set({ status: "draft", updatedAt: now })
          .where(eq(blogs.id, existing.id))
          .returning()
        return { outcome: "keep", blog }
      }
    }

    // A run that is cut off must not leave an unapproved text scheduled to go live by itself.
    const needsHold =
      STORY_SPEC[listing.tier].alwaysReview && !isBlogLive(existing, now)
    const [blog] = await tx
      .update(blogs)
      .set({
        generationStatus: "generating",
        generationError: null,
        updatedAt: now,
        ...(needsHold ? { status: "draft" as const } : {}),
      })
      .where(eq(blogs.id, existing.id))
      .returning()
    return { outcome: "write", blog }
  })
}

const stillWriting = (blogId: string) =>
  and(
    eq(blogs.id, blogId),
    eq(blogs.generationStatus, "generating"),
    ne(blogs.status, "archived")
  )

export const saveStory = async (
  { itemType, itemId }: StoryListingRef,
  blog: Blog,
  story: GeneratedBlogData
): Promise<Blog | null> => {
  const table = itemType === "tool" ? tools : products
  // A story that was ever readable keeps its address, so links to it survive a rewrite.
  const slug = hasStoryText(blog)
    ? blog.slug
    : await resolveUniqueBlogSlug(story.slug, blog.id)

  return db.transaction(async (tx) => {
    // The plan, the week or the review can change while the model writes. The lock makes a payment
    // or rejection in progress finish first, so a story is never published on what was true when
    // writing began.
    const [listing] = await tx
      .select({
        tier: table.tier,
        status: table.status,
        isDeleted: table.isDeleted,
        launchDate: table.launchDate,
        images: table.images,
      })
      .from(table)
      .where(eq(table.id, itemId))
      .limit(1)
      .for("share")
    if (!listing) return null

    const now = new Date()
    const { tier, launchDate, images } = listing
    const [saved] = await tx
      .update(blogs)
      .set({
        slug,
        title: story.title,
        metaTitle: story.metaTitle,
        metaDescription: story.metaDescription,
        excerpt: story.excerpt,
        content: story.contentMarkdown,
        verdictRating: null,
        verdictSummary: story.verdictSummary,
        pros: story.pros,
        cons: story.cons,
        faqs: story.faqs,
        readingTimeMinutes: story.readingTimeMinutes,
        coverImageUrl: images[0] ?? null,
        status: resolveStoryStatus({
          tier,
          words: story.wordCount,
          hasQuotation: story.hasQuotation,
          isListingRemoved:
            listing.isDeleted || listing.status === SUBMISSION_STATUS.REJECTED,
          launchDate,
          now,
        }),
        generationStatus: "completed",
        generationError: null,
        publishedAt: launchDate ?? blog.publishedAt ?? now,
        updatedAt: now,
      })
      .where(stillWriting(blog.id))
      .returning()
    return saved ?? null
  })
}

export const failStory = async (
  { itemType, itemId }: StoryListingRef,
  blogId: string,
  error: string
) => {
  const table = itemType === "tool" ? tools : products

  await db.transaction(async (tx) => {
    const [listing] = await tx
      .select({ tier: table.tier })
      .from(table)
      .where(eq(table.id, itemId))
      .limit(1)
      .for("share")
    const [failed] = await tx
      .update(blogs)
      .set({ generationStatus: "failed", generationError: error, updatedAt: new Date() })
      .where(stillWriting(blogId))
      .returning()
    if (!failed || !listing || !isPaidTier(listing.tier)) return

    // An upgrade paid for during the run was turned away as busy, so the earlier text would still
    // go live by itself under a plan that promises a review.
    const approvals = await getStoryApprovals([itemId], tx)
    const mustWait =
      STORY_SPEC[listing.tier].alwaysReview &&
      failed.status === "scheduled" &&
      !isBlogLive(failed) &&
      !isApprovedForPlan(approvals.get(itemId), listing.tier)
    if (mustWait) {
      await tx.update(blogs).set({ status: "draft" }).where(eq(blogs.id, blogId))
    }
  })
}
