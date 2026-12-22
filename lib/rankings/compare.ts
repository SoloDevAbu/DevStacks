import { TIER, isPaidTier, type Tier } from "@/constants/plans"
import {
  POPULAR_BUILDING_BLOCKS_WEIGHTS,
  TIER_SORT_WEIGHT,
} from "@/constants/rankings"
import type { RankedItem } from "@/lib/rankings/types"

// Shared by the database queries and the client list, so a re-rank after a vote gives the same
// order the next server render will.
export const getCommunityScore = (item: RankedItem) =>
  item.itemKind === "tool" ? item.upvotesCount : item.likesCount

const getCreatedTime = ({ createdAt }: RankedItem) =>
  createdAt ? new Date(createdAt).getTime() : 0

const compareIds = (a: RankedItem, b: RankedItem) =>
  a.id === b.id ? 0 : a.id < b.id ? -1 : 1

// Must stay identical to communityOrder in lib/launches/launch-queries.ts. On equal votes and
// comments the listing submitted first leads, so a tie ranks the same in every list.
export const compareByCommunityVotes = (a: RankedItem, b: RankedItem) =>
  getCommunityScore(b) - getCommunityScore(a) ||
  b.commentsCount - a.commentsCount ||
  getCreatedTime(a) - getCreatedTime(b) ||
  compareIds(a, b)

const getTierWeight = (tier: Tier) =>
  TIER_SORT_WEIGHT[tier] ?? TIER_SORT_WEIGHT[TIER.FREE]

export const compareByTier = (a: { tier: Tier }, b: { tier: Tier }) =>
  getTierWeight(a.tier) - getTierWeight(b.tier)

// Display order only: winners, medals and badges must keep reading the vote-ordered list.
export const applyPaidPlacement = <T extends { tier: Tier }>(
  voteOrderedItems: readonly T[]
) =>
  voteOrderedItems
    .map((item, index) => ({
      ...item,
      organicRank: index + 1,
      isPromoted: isPaidTier(item.tier),
    }))
    .sort(compareByTier)

export const calculatePopularScore = (
  buildsCount: number,
  upvotesCount: number,
  viewsCount: number
) => {
  const rawScore =
    buildsCount * POPULAR_BUILDING_BLOCKS_WEIGHTS.buildsWeight +
    upvotesCount * POPULAR_BUILDING_BLOCKS_WEIGHTS.upvotesWeight +
    viewsCount * POPULAR_BUILDING_BLOCKS_WEIGHTS.viewsWeight
  return Math.round(rawScore * 10) / 10
}

export const compareByPopularScore = (a: RankedItem, b: RankedItem) =>
  (b.score ?? 0) - (a.score ?? 0) || getCreatedTime(b) - getCreatedTime(a)
