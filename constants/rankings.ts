import { PAID_PLACEMENT_DAYS } from "@/constants/placement"
import { TIER, type Tier } from "@/constants/plans"

export const RANKING_MODE = {
  COMMUNITY: "community",
  POPULAR: "popular",
} as const

export type RankingMode = (typeof RANKING_MODE)[keyof typeof RANKING_MODE]

export const DISCOVERY_WINDOW_DAYS = 7

export const PROMOTED_LABEL = "Promoted"

export const PROMOTED_FIRST_RANKED_BY = `${PROMOTED_LABEL} listings first, then ranked by`

export const PROMOTED_DESCRIPTION = "Paid placement. It does not change the rank number."

export const PAID_PLACEMENT_DISCLOSURE = `Paid listings are labelled "${PROMOTED_LABEL}" and shown first, Premium+ before Premium: in the current launch week, and on the default view of the Tools, Products and category pages for ${PAID_PLACEMENT_DAYS} days after launch or upgrade. Paid placement never changes vote counts, rank numbers, medals, weekly winners or badges.`

export const TIER_SORT_WEIGHT: Record<Tier, number> = {
  [TIER.PREMIUM_PLUS]: 0,
  [TIER.PREMIUM]: 1,
  [TIER.FREE]: 2,
}

export const NEW_AND_RISING_WEIGHTS = {
  freshnessMaxScore: 100,
  upvotesWeight: 3.0,
  viewsWeight: 0.05,
  buildsWeight: 8.0,
  commentsWeight: 2.0,
  decayExponent: 1.0,
} as const

export const RISING_TOOLS_WEIGHTS = {
  upvotesWeight: 3.0,
  viewsWeight: 0.05,
  buildsWeight: 8.0,
  commentsWeight: 2.0,
} as const

export const RISING_PRODUCTS_WEIGHTS = {
  upvotesWeight: 3.0,
  viewsWeight: 0.05,
  buildsWeight: 6.0,
  commentsWeight: 2.0,
} as const

export const POPULAR_BUILDING_BLOCKS_WEIGHTS = {
  buildsWeight: 10.0,
  upvotesWeight: 1.5,
  viewsWeight: 0.02,
} as const

export const HOMEPAGE_LIMITS = {
  NEW_AND_RISING: 6,
  RISING_TOOLS: 6,
  RISING_PRODUCTS: 6,
  DEVELOPER_BUILDS: 6,
  RECENTLY_ADDED: 6,
  POPULAR_BUILDING_BLOCKS: 6,
  TODAYS_LAUNCHES: 30,
  TODAYS_LAUNCHES_MAX: 120,
  WEEKLY_LAUNCHES: 30,
  WEEKLY_LAUNCHES_MAX: 120,
} as const

export const DISCOVER_PAGE_LIMIT = 20

export const ALTERNATIVES_SIBLINGS_LIMIT = 20

export const WEEKLY_WINNERS_LIMIT = 3
