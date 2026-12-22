import { BADGE_TOP_PLACEMENTS } from "@/constants/badges"
import {
  compareByCommunityVotes,
  getCommunityScore,
} from "@/lib/rankings/compare"
import type { RankedItem } from "@/lib/rankings/types"

export type PodiumSpot<T extends RankedItem = RankedItem> = {
  rank: number
  item: T
}

// The only definition of a weekly winner, shared by the badge, the winner email, the results page
// and the sidebar. It re-sorts by votes, so a list that shows paid listings first can never change who won, and
// a listing nobody voted for does not win a quiet week.
export const pickPodium = <T extends RankedItem>(
  launches: readonly T[]
): PodiumSpot<T>[] =>
  launches
    .filter((item) => getCommunityScore(item) > 0)
    .sort(compareByCommunityVotes)
    .slice(0, BADGE_TOP_PLACEMENTS)
    .map((item, index) => ({ rank: index + 1, item }))
