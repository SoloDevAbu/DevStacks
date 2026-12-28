import { db } from "@/db"
import {
  launchPacks,
  payments,
  productComments,
  products,
  rewardComments,
  rewards,
  toolComments,
  tools,
  users,
} from "@/db/schema"
import { recordAdminAction } from "@/db/queries/admin/audit"
import { ADMIN_AUDIT_ACTION, ADMIN_AUDIT_TARGET } from "@/constants/admin"
import { ITEM_KIND, type ItemKind } from "@/constants/items"
import {
  FREE_LAUNCH_PERCENT,
  REWARD_DECISION,
  REWARD_RULES,
  REWARD_STATUS,
  REWARD_STEPS,
  REWARD_TIER,
  type RewardDecision,
} from "@/constants/rewards"
import {
  addDays,
  isSameRewardWeek,
  shiftRewardWeek,
  type RewardWeek,
} from "@/utils/rewards/progress"
import { and, asc, eq, inArray, lt } from "drizzle-orm"

export interface RewardCommentRow extends RewardWeek {
  id: string
  itemType: ItemKind
  itemName: string
  itemSlug: string
  body: string
  createdAt: Date
}

const getRunWeeks = (reward: RewardWeek): RewardWeek[] =>
  REWARD_STEPS.map((_, index) => shiftRewardWeek(reward, -index))

const getCountedComments = (userIds: string[]) =>
  db
    .select({
      userId: rewardComments.userId,
      isoYear: rewardComments.isoYear,
      isoWeek: rewardComments.isoWeek,
      createdAt: rewardComments.createdAt,
      toolCommentId: rewardComments.toolCommentId,
      productCommentId: rewardComments.productCommentId,
      toolBody: toolComments.body,
      productBody: productComments.body,
      toolName: tools.name,
      productName: products.name,
      toolSlug: tools.slug,
      productSlug: products.slug,
    })
    .from(rewardComments)
    .leftJoin(toolComments, eq(toolComments.id, rewardComments.toolCommentId))
    .leftJoin(tools, eq(tools.id, toolComments.toolId))
    .leftJoin(
      productComments,
      eq(productComments.id, rewardComments.productCommentId)
    )
    .leftJoin(products, eq(products.id, productComments.productId))
    .where(inArray(rewardComments.userId, userIds))
    .orderBy(asc(rewardComments.createdAt))

const toCommentRow = (
  row: Awaited<ReturnType<typeof getCountedComments>>[number]
): RewardCommentRow => ({
  id: row.toolCommentId ?? row.productCommentId ?? "",
  itemType: row.toolCommentId ? ITEM_KIND.TOOL : ITEM_KIND.PRODUCT,
  itemName: row.toolName ?? row.productName ?? "Deleted launch",
  itemSlug: row.toolSlug ?? row.productSlug ?? "",
  body: row.toolBody ?? row.productBody ?? "",
  isoYear: row.isoYear,
  isoWeek: row.isoWeek,
  createdAt: row.createdAt,
})

// Free launches waiting for approval, oldest first, with the comments of their four weeks.
export const getPendingFreeLaunches = async () => {
  const pending = await db
    .select({
      id: rewards.id,
      userId: rewards.userId,
      isoYear: rewards.isoYear,
      isoWeek: rewards.isoWeek,
      createdAt: rewards.createdAt,
      userName: users.name,
      userEmail: users.email,
    })
    .from(rewards)
    .innerJoin(users, eq(users.id, rewards.userId))
    .where(eq(rewards.status, REWARD_STATUS.PENDING))
    .orderBy(asc(rewards.createdAt))
  if (pending.length === 0) return []

  const comments = await getCountedComments(pending.map(({ userId }) => userId))
  return pending.map((reward) => {
    const weeks = getRunWeeks(reward)
    return {
      ...reward,
      comments: comments
        .filter(
          (comment) =>
            comment.userId === reward.userId &&
            weeks.some((week) => isSameRewardWeek(week, comment))
        )
        .map(toCommentRow),
    }
  })
}

export type PendingFreeLaunch = Awaited<
  ReturnType<typeof getPendingFreeLaunches>
>[number]

// The admin menu shows this on every page, so it must not take the panel down with it.
export const countPendingFreeLaunches = async (): Promise<number> => {
  try {
    return await db.$count(rewards, eq(rewards.status, REWARD_STATUS.PENDING))
  } catch (error) {
    console.error("[Admin] Counting pending free launches failed:", error)
    return 0
  }
}

// Returns false when the reward no longer waits for a decision.
export const decideFreeLaunch = ({
  id,
  decision,
  adminId,
  now = new Date(),
}: {
  id: string
  decision: RewardDecision
  adminId: string
  now?: Date
}): Promise<boolean> =>
  db.transaction(async (tx) => {
    const isApproved = decision === REWARD_DECISION.APPROVE
    const expiresAt = isApproved
      ? addDays(now, REWARD_RULES.FREE_LAUNCH_DAYS)
      : null
    const [reward] = await tx
      .update(rewards)
      .set({
        status: isApproved ? REWARD_STATUS.ACTIVE : REWARD_STATUS.DECLINED,
        expiresAt,
      })
      .where(
        and(eq(rewards.id, id), eq(rewards.status, REWARD_STATUS.PENDING))
      )
      .returning()
    if (!reward) return false

    if (expiresAt) {
      // A paid row without a plan is a pack, so the launch is used like one from a bought pack.
      const [payment] = await tx
        .insert(payments)
        .values({
          userId: reward.userId,
          paymentType: "listing",
          tier: null,
          amount: 0,
          status: "succeeded",
          metadata: JSON.stringify({ rewardId: reward.id }),
        })
        .returning({ id: payments.id })
      await tx.insert(launchPacks).values({
        paymentId: payment.id,
        userId: reward.userId,
        tier: REWARD_TIER,
        launchesTotal: 1,
        expiresAt,
      })
      await tx
        .update(rewards)
        .set({ paymentId: payment.id })
        .where(eq(rewards.id, reward.id))
      await tx
        .update(rewards)
        .set({ status: REWARD_STATUS.REPLACED })
        .where(
          and(
            eq(rewards.userId, reward.userId),
            eq(rewards.status, REWARD_STATUS.ACTIVE),
            lt(rewards.percentOff, FREE_LAUNCH_PERCENT),
            lt(rewards.createdAt, reward.createdAt)
          )
        )
    }

    await recordAdminAction(
      {
        adminId,
        action: isApproved
          ? ADMIN_AUDIT_ACTION.REWARD_APPROVED
          : ADMIN_AUDIT_ACTION.REWARD_DECLINED,
        targetType: ADMIN_AUDIT_TARGET.REWARD,
        targetId: reward.id,
        metadata: { userId: reward.userId },
      },
      tx
    )
    return true
  })
