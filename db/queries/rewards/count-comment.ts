import { db } from "@/db"
import {
  productComments,
  rewardComments,
  rewards,
  toolComments,
} from "@/db/schema"
import type { DbClient } from "@/db/queries/listings/check-url"
import {
  countWeekComments,
  getRecentRewards,
  getRewardProgress,
  lockRewards,
  type RewardProgress,
} from "@/db/queries/rewards/state"
import { getRewardsStart } from "@/db/queries/rewards/start"
import type { LaunchItemType } from "@/constants/launches"
import {
  COMMENT_VERDICT,
  FREE_LAUNCH_PERCENT,
  REWARD_RULES,
  REWARD_STATUS,
  type CommentVerdict,
} from "@/constants/rewards"
import { getISOWeek, getListingLaunchWeek } from "@/utils/iso-weeks"
import { getCommentLength, hashComment } from "@/utils/rewards/comment"
import {
  addDays,
  getNextPosition,
  getPercentForPosition,
  isSameRewardWeek,
  type RewardWeek,
} from "@/utils/rewards/progress"
import { and, eq, ne, or } from "drizzle-orm"

export interface CommentReward extends RewardProgress {
  verdict: CommentVerdict
  // Set when this comment finished the week.
  earnedPercent: number | null
}

interface CountedComment {
  userId: string
  itemType: LaunchItemType
  listing: {
    id: string
    submitterId: string | null
    launchYear: number | null
    launchWeek: number | null
    createdAt: Date
  }
  comment: { id: string; body: string }
  now?: Date
}

const isThisWeeksLaunch = (
  listing: CountedComment["listing"],
  week: RewardWeek
): boolean => {
  const launched = getListingLaunchWeek(listing)
  return launched?.year === week.isoYear && launched.week === week.isoWeek
}

const findDuplicate = async (
  client: DbClient,
  { userId, itemType, listing, comment }: CountedComment,
  bodyHash: string
): Promise<CommentVerdict | null> => {
  const counted = await client
    .select({ itemId: rewardComments.itemId, userId: rewardComments.userId })
    .from(rewardComments)
    .where(
      or(
        eq(rewardComments.bodyHash, bodyHash),
        and(
          eq(rewardComments.userId, userId),
          eq(rewardComments.itemId, listing.id)
        )
      )
    )
  if (
    counted.some((row) => row.userId === userId && row.itemId === listing.id)
  ) {
    return COMMENT_VERDICT.REPEAT
  }
  if (counted.length > 0) return COMMENT_VERDICT.COPIED

  // Comments that never counted, such as those from before rewards, can be copied too.
  const table = itemType === "tool" ? toolComments : productComments
  const itemColumn =
    itemType === "tool" ? toolComments.toolId : productComments.productId
  const others = await client
    .select({ body: table.body })
    .from(table)
    .where(and(eq(itemColumn, listing.id), ne(table.id, comment.id)))
  return others.some(({ body }) => hashComment(body) === bodyHash)
    ? COMMENT_VERDICT.COPIED
    : null
}

const earnReward = async (
  client: DbClient,
  userId: string,
  week: RewardWeek,
  now: Date
): Promise<number | null> => {
  const earned = await getRecentRewards(client, userId)
  if (earned.some((reward) => isSameRewardWeek(reward, week))) return null

  const position = getNextPosition(earned[0], week)
  const percentOff = getPercentForPosition(position, earned, now)
  const isFreeLaunch = percentOff === FREE_LAUNCH_PERCENT
  await client.insert(rewards).values({
    userId,
    isoYear: week.isoYear,
    isoWeek: week.isoWeek,
    position,
    percentOff,
    status: isFreeLaunch ? REWARD_STATUS.PENDING : REWARD_STATUS.ACTIVE,
    expiresAt: isFreeLaunch ? null : addDays(now, REWARD_RULES.DISCOUNT_DAYS),
    createdAt: now,
  })
  return percentOff
}

// Returns null where rewards play no part: a launch from another week, or before rewards start.
export const countRewardComment = async (
  counted: CountedComment
): Promise<CommentReward | null> => {
  const { userId, itemType, listing, comment, now = new Date() } = counted
  const week = getISOWeek(now)
  if (!isThisWeeksLaunch(listing, week)) return null
  if (await getRewardsStart(db, now)) return null

  return db.transaction(async (tx) => {
    await lockRewards(tx, userId)

    const getVerdict = async (): Promise<CommentVerdict> => {
      if (listing.submitterId === userId) return COMMENT_VERDICT.OWN_LAUNCH
      if (getCommentLength(comment.body) < REWARD_RULES.MIN_COMMENT_LENGTH) {
        return COMMENT_VERDICT.TOO_SHORT
      }
      const bodyHash = hashComment(comment.body)
      const duplicate = await findDuplicate(tx, counted, bodyHash)
      if (duplicate) return duplicate
      await tx.insert(rewardComments).values({
        userId,
        itemId: listing.id,
        ...(itemType === "tool"
          ? { toolCommentId: comment.id }
          : { productCommentId: comment.id }),
        isoYear: week.isoYear,
        isoWeek: week.isoWeek,
        bodyHash,
      })
      return COMMENT_VERDICT.COUNTED
    }

    const verdict = await getVerdict()
    const done = await countWeekComments(tx, userId, week)
    const earnedPercent =
      verdict === COMMENT_VERDICT.COUNTED &&
      done >= REWARD_RULES.LAUNCHES_PER_WEEK
        ? await earnReward(tx, userId, week, now)
        : null
    const earned = await getRecentRewards(tx, userId)
    return {
      verdict,
      earnedPercent,
      ...getRewardProgress(earned, done, week, now),
    }
  })
}
