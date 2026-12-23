import { BADGE_TOP_PLACEMENTS } from "@/constants/badges"
import { getCachedWeeklyLaunches } from "@/lib/launches/weekly-launches"
import { pickPodium } from "@/lib/rankings/podium"
import { getListingLaunchWeek, isCompletedWeek } from "@/utils/iso-weeks"

export interface WeeklyPlacement {
  rank: number
  year: number
  week: number
}

// Only a finished week has a podium.
export const getWeeklyPlacement = async (listing: {
  id: string
  launchYear?: number | null
  launchWeek?: number | null
  createdAt?: Date | string | null
}): Promise<WeeklyPlacement | null> => {
  const launchWeek = getListingLaunchWeek(listing)
  if (!launchWeek || !isCompletedWeek(launchWeek.year, launchWeek.week)) {
    return null
  }

  const topLaunches = await getCachedWeeklyLaunches(
    launchWeek.year,
    launchWeek.week,
    BADGE_TOP_PLACEMENTS
  )
  const spot = pickPodium(topLaunches).find(
    ({ item }) => item.id === listing.id
  )

  return spot ? { rank: spot.rank, ...launchWeek } : null
}

export const getPlacementLabel = ({ rank, year, week }: WeeklyPlacement) =>
  rank === 1
    ? `WEEKLY WINNER · W${week} ${year}`
    : `#${rank} OF WEEK ${week} · ${year}`
