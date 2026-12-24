import { TIER, TIER_ORDER, type Tier } from "@/constants/plans"
import {
  getISOWeekRange,
  getUpcomingLaunchWeeks,
  type ISOWeekInfo,
} from "@/utils/iso-weeks"

export interface RequestedWeek {
  year: number
  week: number
}

// Returns null when the listing keeps its current week. A public listing never moves, because a
// future week would hide a live page. Any other listing is never left in a week that has started.
export const resolvePaidLaunchWeek = ({
  requested,
  saved = null,
  isPublic,
  now = new Date(),
}: {
  requested: RequestedWeek | null
  saved?: RequestedWeek | null
  isPublic: boolean
  now?: Date
}): ISOWeekInfo | null => {
  const target = requested ?? saved
  if (!target || isPublic) return null

  const { startDate, endDate } = getISOWeekRange(target.year, target.week)
  if (startDate > now) {
    if (!requested) return null
    return {
      isoYear: requested.year,
      isoWeek: requested.week,
      startDate,
      endDate,
    }
  }
  return getUpcomingLaunchWeeks(now, 1)[0]
}

const tierRank = (tier: Tier | null | undefined): number =>
  TIER_ORDER.indexOf(tier ?? TIER.FREE)

export const isTierUpgrade = (
  current: Tier | null | undefined,
  next: Tier | null | undefined
): boolean => tierRank(next) > tierRank(current)

export const highestTier = (
  ...tiers: ReadonlyArray<Tier | null | undefined>
): Tier =>
  tiers.reduce<Tier>(
    (best, tier) => (tier && isTierUpgrade(best, tier) ? tier : best),
    TIER.FREE
  )
