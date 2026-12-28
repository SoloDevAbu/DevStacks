import { db } from "@/db"
import { rewardComments, rewards } from "@/db/schema"
import type { DbClient } from "@/db/queries/listings/check-url"
import { getRewardsStart } from "@/db/queries/rewards/start"
import { REWARD_RULES, REWARD_STATUS } from "@/constants/rewards"
import { getISOWeek } from "@/utils/iso-weeks"
import {
  getHeldReward,
  getNextPosition,
  getPercentForPosition,
  isSameRewardWeek,
  shiftRewardWeek,
  type EarnedReward,
  type RewardWeek,
} from "@/utils/rewards/progress"
import { and, count, desc, eq, ne, sql } from "drizzle-orm"

// Enough to reach every reward that can still be used or that holds back another free launch.
const RECENT_REWARDS = 20

export const lockRewards = (client: DbClient, userId: string) =>
  client.execute(
    sql`SELECT pg_advisory_xact_lock(hashtext(${`rewards:${userId}`}))`
  )

// Newest week first.
export const getRecentRewards = (
  client: DbClient,
  userId: string
): Promise<EarnedReward[]> =>
  client
    .select({
      id: rewards.id,
      isoYear: rewards.isoYear,
      isoWeek: rewards.isoWeek,
      position: rewards.position,
      percentOff: rewards.percentOff,
      status: rewards.status,
      expiresAt: rewards.expiresAt,
      createdAt: rewards.createdAt,
    })
    .from(rewards)
    .where(
      and(
        eq(rewards.userId, userId),
        ne(rewards.status, REWARD_STATUS.CANCELLED)
      )
    )
    .orderBy(desc(rewards.isoYear), desc(rewards.isoWeek))
    .limit(RECENT_REWARDS)

export const countWeekComments = async (
  client: DbClient,
  userId: string,
  { isoYear, isoWeek }: RewardWeek
): Promise<number> => {
  const [row] = await client
    .select({ value: count() })
    .from(rewardComments)
    .where(
      and(
        eq(rewardComments.userId, userId),
        eq(rewardComments.isoYear, isoYear),
        eq(rewardComments.isoWeek, isoWeek)
      )
    )
  return row?.value ?? 0
}

export interface RewardProgress {
  done: number
  isWeekDone: boolean
  // What this week earns, or next week once this one is done.
  nextPercent: number
}

export const getRewardProgress = (
  earned: EarnedReward[],
  done: number,
  week: RewardWeek,
  now: Date
): RewardProgress => {
  const isWeekDone = earned.some((reward) => isSameRewardWeek(reward, week))
  const nextWeek = isWeekDone ? shiftRewardWeek(week, 1) : week
  return {
    done: Math.min(done, REWARD_RULES.LAUNCHES_PER_WEEK),
    isWeekDone,
    nextPercent: getPercentForPosition(
      getNextPosition(earned[0], nextWeek),
      earned,
      now
    ),
  }
}

export const getRewardState = async (userId: string, now: Date = new Date()) => {
  const week = getISOWeek(now)
  const [earned, done, startsAt] = await Promise.all([
    getRecentRewards(db, userId),
    countWeekComments(db, userId, week),
    getRewardsStart(db, now),
  ])
  const held = getHeldReward(earned, now)
  return {
    ...getRewardProgress(earned, done, week, now),
    startsAt,
    held: held && {
      id: held.id,
      percentOff: held.percentOff,
      status: held.status,
      expiresAt: held.expiresAt,
    },
  }
}

export type RewardState = Awaited<ReturnType<typeof getRewardState>>
