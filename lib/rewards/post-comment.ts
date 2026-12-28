import { NextResponse } from "next/server"
import {
  countRewardComment,
  type CommentReward,
} from "@/db/queries/rewards/count-comment"
import { COMMENT_HOURLY_LIMIT } from "@/constants/rewards"
import { isRateLimitedDb } from "@/lib/rate-limit-db"

const HOUR_MS = 60 * 60 * 1000

export const getCommentLimitError = async (
  userId: string
): Promise<NextResponse | null> =>
  (await isRateLimitedDb(`comment:user:${userId}`, HOUR_MS, COMMENT_HOURLY_LIMIT))
    ? NextResponse.json(
        { error: "You've posted a lot of comments. Please try again in an hour." },
        { status: 429 }
      )
    : null

// The comment is saved by now, so a failure here must not look like a failed comment.
export const countTowardReward = async (
  comment: Parameters<typeof countRewardComment>[0]
): Promise<CommentReward | null> => {
  try {
    return await countRewardComment(comment)
  } catch (error) {
    console.error("[Rewards] Counting a comment failed:", error)
    return null
  }
}
