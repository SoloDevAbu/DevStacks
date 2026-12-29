import {
  FREE_LAUNCH_PERCENT,
  REWARD_RULES,
  REWARD_STATUS,
  REWARD_STEPS,
  type RewardStatus,
} from "@/constants/rewards"
import { DAY_MS } from "@/utils/date"
import { shiftWeek } from "@/utils/iso-weeks"

export interface RewardWeek {
  isoYear: number
  isoWeek: number
}

export interface EarnedReward extends RewardWeek {
  id: string
  position: number
  percentOff: number
  status: RewardStatus
  expiresAt: Date | null
  createdAt: Date
}

export const addDays = (date: Date, days: number): Date =>
  new Date(date.getTime() + days * DAY_MS)

export const isSameRewardWeek = (a: RewardWeek, b: RewardWeek): boolean =>
  a.isoYear === b.isoYear && a.isoWeek === b.isoWeek

export const shiftRewardWeek = (
  { isoYear, isoWeek }: RewardWeek,
  delta: number
): RewardWeek => {
  const { year, week } = shiftWeek(isoYear, isoWeek, delta)
  return { isoYear: year, isoWeek: week }
}

// Which week in a row a finished `week` is. Only an unused reward from the week before carries on.
export const getNextPosition = (
  previous: Pick<EarnedReward, "isoYear" | "isoWeek" | "position" | "status"> | undefined,
  week: RewardWeek
): number => {
  const carriesOn =
    previous?.status === REWARD_STATUS.ACTIVE &&
    previous.position < REWARD_STEPS.length &&
    isSameRewardWeek(previous, shiftRewardWeek(week, -1))
  return carriesOn ? previous.position + 1 : 1
}

const hasRecentFreeLaunch = (rewards: EarnedReward[], now: Date): boolean =>
  rewards.some(
    ({ percentOff, status, createdAt }) =>
      percentOff === FREE_LAUNCH_PERCENT &&
      status !== REWARD_STATUS.DECLINED &&
      status !== REWARD_STATUS.CANCELLED &&
      createdAt > addDays(now, -REWARD_RULES.REPEAT_DAYS)
  )

export const getPercentForPosition = (
  position: number,
  rewards: EarnedReward[],
  now: Date
): number => {
  const percent = REWARD_STEPS[position - 1]
  return percent === FREE_LAUNCH_PERCENT && hasRecentFreeLaunch(rewards, now)
    ? REWARD_STEPS[REWARD_STEPS.length - 2]
    : percent
}

export const isDiscountUsable = (
  { percentOff, status, expiresAt }: EarnedReward,
  now: Date
): boolean =>
  percentOff < FREE_LAUNCH_PERCENT &&
  status === REWARD_STATUS.ACTIVE &&
  expiresAt !== null &&
  expiresAt > now

// The one reward a person holds: a free launch under review, or else their largest discount. An
// approved free launch is not here, because it is used like a launch from a pack.
export const getHeldReward = (
  rewards: EarnedReward[],
  now: Date
): EarnedReward | null =>
  rewards.find(({ status }) => status === REWARD_STATUS.PENDING) ??
  rewards
    .filter((reward) => isDiscountUsable(reward, now))
    .sort(
      (a, b) =>
        b.percentOff - a.percentOff ||
        b.expiresAt!.getTime() - a.expiresAt!.getTime()
    )[0] ??
  null

// The reward of a week and those of the weeks after it that carried on from it.
export const getDependentRewards = (
  rewards: EarnedReward[],
  week: RewardWeek
): EarnedReward[] => {
  const first = rewards.find((reward) => isSameRewardWeek(reward, week))
  if (!first) return []
  const next = rewards.find(
    (reward) =>
      reward.position === first.position + 1 &&
      isSameRewardWeek(reward, shiftRewardWeek(week, 1))
  )
  return next ? [first, ...getDependentRewards(rewards, next)] : [first]
}
