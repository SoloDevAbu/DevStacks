import { db } from "@/db"
import {
  launchPacks,
  productComments,
  products,
  rewardComments,
  rewards,
  toolComments,
  tools,
  users,
} from "@/db/schema"
import type { DbClient } from "@/db/queries/listings/check-url"
import { recordAdminAction } from "@/db/queries/admin/audit"
import {
  countWeekComments,
  getRecentRewards,
  lockRewards,
} from "@/db/queries/rewards/state"
import { ADMIN_AUDIT_ACTION, ADMIN_AUDIT_TARGET } from "@/constants/admin"
import { ITEM_KIND, type ItemKind } from "@/constants/items"
import { ADMIN_PAGE_SIZE } from "@/constants/moderation"
import {
  FREE_LAUNCH_PERCENT,
  REWARD_RULES,
  REWARD_STATUS,
} from "@/constants/rewards"
import {
  getDependentRewards,
  type RewardWeek,
} from "@/utils/rewards/progress"
import { desc, eq, inArray, sql } from "drizzle-orm"

const commentTable = (itemType: ItemKind) =>
  itemType === ITEM_KIND.TOOL
    ? { comments: toolComments, items: tools, itemId: toolComments.toolId }
    : {
        comments: productComments,
        items: products,
        itemId: productComments.productId,
      }

const selectComments = async (itemType: ItemKind, limit: number) => {
  const { comments, items, itemId } = commentTable(itemType)
  const rows = await db
    .select({
      id: comments.id,
      body: comments.body,
      createdAt: comments.createdAt,
      itemName: items.name,
      itemSlug: items.slug,
      userName: users.name,
      userEmail: users.email,
    })
    .from(comments)
    .innerJoin(items, eq(items.id, itemId))
    .innerJoin(users, eq(users.id, comments.userId))
    .orderBy(desc(comments.createdAt))
    .limit(limit)
  return rows.map((row) => ({ ...row, itemType }))
}

export const getAdminComments = async ({
  page = 1,
  pageSize = ADMIN_PAGE_SIZE,
}: { page?: number; pageSize?: number } = {}) => {
  // Each source is newest-first, so the first page*pageSize rows of each cover the merged page.
  const window = page * pageSize
  const [toolRows, productRows, toolTotal, productTotal] = await Promise.all([
    selectComments(ITEM_KIND.TOOL, window),
    selectComments(ITEM_KIND.PRODUCT, window),
    db.$count(toolComments),
    db.$count(productComments),
  ])
  return {
    rows: [...toolRows, ...productRows]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(window - pageSize, window),
    total: toolTotal + productTotal,
  }
}

// A week that falls short takes its reward with it, and the later ones that were built on it. Used
// rewards stay used. Returns how many were cancelled.
const cancelRewards = async (
  client: DbClient,
  userId: string,
  week: RewardWeek
): Promise<number> => {
  const done = await countWeekComments(client, userId, week)
  if (done >= REWARD_RULES.LAUNCHES_PER_WEEK) return 0

  const unused = getDependentRewards(
    await getRecentRewards(client, userId),
    week
  ).filter(
    ({ status }) =>
      status === REWARD_STATUS.ACTIVE || status === REWARD_STATUS.PENDING
  )
  if (unused.length === 0) return 0

  const cancelled = await client
    .update(rewards)
    .set({ status: REWARD_STATUS.CANCELLED })
    .where(
      inArray(
        rewards.id,
        unused.map(({ id }) => id)
      )
    )
    .returning({
      percentOff: rewards.percentOff,
      paymentId: rewards.paymentId,
    })
  for (const { percentOff, paymentId } of cancelled) {
    if (percentOff !== FREE_LAUNCH_PERCENT || !paymentId) continue
    await client
      .update(launchPacks)
      .set({ expiresAt: new Date() })
      .where(eq(launchPacks.paymentId, paymentId))
  }
  return cancelled.length
}

// Returns null when the comment is already gone.
export const removeComment = ({
  itemType,
  id,
  adminId,
}: {
  itemType: ItemKind
  id: string
  adminId: string
}) =>
  db.transaction(async (tx) => {
    const { comments, items, itemId } = commentTable(itemType)
    const [comment] = await tx
      .select({
        userId: comments.userId,
        body: comments.body,
        itemId: items.id,
        itemName: items.name,
        slug: items.slug,
      })
      .from(comments)
      .innerJoin(items, eq(items.id, itemId))
      .where(eq(comments.id, id))
    if (!comment) return null

    await lockRewards(tx, comment.userId)
    const [counted] = await tx
      .select({
        isoYear: rewardComments.isoYear,
        isoWeek: rewardComments.isoWeek,
      })
      .from(rewardComments)
      .where(
        eq(
          itemType === ITEM_KIND.TOOL
            ? rewardComments.toolCommentId
            : rewardComments.productCommentId,
          id
        )
      )

    const removed = await tx
      .delete(comments)
      .where(eq(comments.id, id))
      .returning({ id: comments.id })
    if (removed.length === 0) return null
    await tx
      .update(items)
      .set({ commentsCount: sql`GREATEST(${items.commentsCount} - 1, 0)` })
      .where(eq(items.id, comment.itemId))

    const cancelledRewards = counted
      ? await cancelRewards(tx, comment.userId, counted)
      : 0

    await recordAdminAction(
      {
        adminId,
        action: ADMIN_AUDIT_ACTION.COMMENT_REMOVED,
        targetType: ADMIN_AUDIT_TARGET.COMMENT,
        targetId: id,
        metadata: {
          userId: comment.userId,
          name: comment.itemName,
          slug: comment.slug,
          body: comment.body,
          cancelledRewards,
        },
      },
      tx
    )
    return { slug: comment.slug, cancelledRewards }
  })
