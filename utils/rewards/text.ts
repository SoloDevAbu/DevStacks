import {
  COMMENT_VERDICT,
  FREE_LAUNCH_PERCENT,
  REWARD_RULES,
  describeReward,
} from "@/constants/rewards"
import type { CommentRewardDto } from "@/lib/api/rewards"
import { formatLongDate } from "@/utils/date"

const { LAUNCHES_PER_WEEK, MIN_COMMENT_LENGTH, DISCOUNT_DAYS } = REWARD_RULES

const REFUSED_TEXT = {
  [COMMENT_VERDICT.TOO_SHORT]: `This comment is posted, but it has fewer than ${MIN_COMMENT_LENGTH} characters, so it doesn't count toward a reward. A longer one will.`,
  [COMMENT_VERDICT.OWN_LAUNCH]:
    "Comments on your own launch don't count toward a reward.",
  [COMMENT_VERDICT.REPEAT]:
    "One comment per launch counts toward a reward, and you already have one here.",
  [COMMENT_VERDICT.COPIED]:
    "This comment repeats another one, so it doesn't count toward a reward.",
} as const

export const describeRewardStart = (startsAt: Date | string): string =>
  `Starts Monday, ${formatLongDate(new Date(startsAt).toISOString())}.`

export const describeFirstWeek = (
  startsAt: string,
  nextPercent: number
): string =>
  `${describeRewardStart(startsAt)} Comment on ${LAUNCHES_PER_WEEK} launches that week for ${describeReward(nextPercent)}.`

export const describeWeekProgress = (done: number, nextPercent: number): string => {
  const left = LAUNCHES_PER_WEEK - done
  const more = left === 1 ? "One more" : `${left} more`
  return `${done} of ${LAUNCHES_PER_WEEK} done this week. ${more} for ${describeReward(nextPercent)}.`
}

export const describeDoneWeek = (nextPercent: number): string =>
  `This week is done. Do the same next week for ${describeReward(nextPercent)}.`

export const describeCommentReward = ({
  verdict,
  done,
  earnedPercent,
  nextPercent,
}: CommentRewardDto): string => {
  if (verdict !== COMMENT_VERDICT.COUNTED) return REFUSED_TEXT[verdict]
  if (earnedPercent === FREE_LAUNCH_PERCENT) {
    return `Four weeks in a row: you earned ${describeReward(earnedPercent)}. We read your comments first, then it appears in your dashboard.`
  }
  if (earnedPercent) {
    return `You earned ${describeReward(earnedPercent)}. Use it from your dashboard within ${DISCOUNT_DAYS} days.`
  }
  return done >= LAUNCHES_PER_WEEK
    ? describeDoneWeek(nextPercent)
    : describeWeekProgress(done, nextPercent)
}
