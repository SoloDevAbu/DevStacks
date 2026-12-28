import { PLANS, TIER, formatPrice } from "@/constants/plans"
import { ROUTES } from "@/constants/routes"

export const REWARD_RULES = {
  LAUNCHES_PER_WEEK: 3,
  MIN_COMMENT_LENGTH: 80,
  DISCOUNT_DAYS: 30,
  FREE_LAUNCH_DAYS: 90,
  // One free launch per person, and one reward per website, in this many days.
  REPEAT_DAYS: 90,
} as const

export const FREE_LAUNCH_PERCENT = 100

// What each week in a row earns, in percent off the plan below.
export const REWARD_STEPS = [10, 25, 50, FREE_LAUNCH_PERCENT] as const

export const REWARD_TIER = TIER.PREMIUM
export const REWARD_PLAN = PLANS[REWARD_TIER]

export const REWARD_STATUS = {
  ACTIVE: "active",
  // A free launch waits for the owner to read its comments.
  PENDING: "pending",
  DECLINED: "declined",
  USED: "used",
  // A later reward took its place.
  REPLACED: "replaced",
  // One of its comments was removed.
  CANCELLED: "cancelled",
} as const

export type RewardStatus = (typeof REWARD_STATUS)[keyof typeof REWARD_STATUS]

export const COMMENT_VERDICT = {
  COUNTED: "counted",
  TOO_SHORT: "too_short",
  OWN_LAUNCH: "own_launch",
  REPEAT: "repeat",
  COPIED: "copied",
} as const

export type CommentVerdict =
  (typeof COMMENT_VERDICT)[keyof typeof COMMENT_VERDICT]

export const COMMENT_HOURLY_LIMIT = 20

export const REWARD_UNAVAILABLE_CODE = "reward_unavailable"

export const REWARD_DECISION = { APPROVE: "approve", DECLINE: "decline" } as const

export type RewardDecision =
  (typeof REWARD_DECISION)[keyof typeof REWARD_DECISION]

// Sites that host many makers, where only the full address tells two projects apart.
export const SHARED_HOSTS: readonly string[] = [
  "github.com",
  "gitlab.com",
  "npmjs.com",
  "pypi.org",
  "producthunt.com",
  "huggingface.co",
  "apps.apple.com",
  "play.google.com",
  "chromewebstore.google.com",
  "marketplace.visualstudio.com",
]

export const REWARDS_ANCHOR = "rewards"
export const REWARDS_HREF = `${ROUTES.PRICING}#${REWARDS_ANCHOR}`

export const getRewardPriceInCents = (percentOff: number): number =>
  Math.round((REWARD_PLAN.priceInCents * (100 - percentOff)) / 100)

export const getRewardPrice = (percentOff: number): string =>
  formatPrice(getRewardPriceInCents(percentOff))

export const describeReward = (percentOff: number): string =>
  percentOff === FREE_LAUNCH_PERCENT
    ? `a free ${REWARD_PLAN.name} launch`
    : `${percentOff}% off ${REWARD_PLAN.name}`

const { LAUNCHES_PER_WEEK, MIN_COMMENT_LENGTH, DISCOUNT_DAYS, FREE_LAUNCH_DAYS } =
  REWARD_RULES

export const REWARD_SUMMARY = `Comment on ${LAUNCHES_PER_WEEK} of this week's launches to earn money off ${REWARD_PLAN.name}. Four weeks in a row can earn ${describeReward(FREE_LAUNCH_PERCENT)}.`

export const REWARD_RULE_TEXTS: readonly string[] = [
  `Each week, comment on ${LAUNCHES_PER_WEEK} different launches from that week. Weeks run Monday to Sunday, UTC.`,
  `A comment counts when it has at least ${MIN_COMMENT_LENGTH} characters and no links, is your own writing, and is not on your own launch. One comment counts per launch.`,
  "Criticism counts as much as praise. Upvotes are welcome, but they earn nothing.",
  `Discounts work for ${DISCOUNT_DAYS} days, and a free launch for ${FREE_LAUNCH_DAYS} days. You hold one reward at a time.`,
  "If you miss a week or use a discount, you start again from week 1. A missed week doesn't take away a discount you already have.",
  `Our team reads your comments before a free launch is given. Each person can get one every 3 months; four weeks in a row before that earns ${describeReward(50)} instead.`,
  `Rewards work on ${REWARD_PLAN.name} (${REWARD_PLAN.price}) only, for a new launch or an upgrade, and can't be combined with other offers. One website can use one reward every 3 months.`,
  "If we remove a comment because it breaks these rules, the reward it earned is cancelled.",
]

// Read on each call. The codes stay out of the repository because it is public.
export const getRewardDiscountCode = (percentOff: number): string | undefined => {
  const codes: Record<number, string | undefined> = {
    10: process.env.DODO_DISCOUNT_REWARD_10,
    25: process.env.DODO_DISCOUNT_REWARD_25,
    50: process.env.DODO_DISCOUNT_REWARD_50,
  }
  return codes[percentOff] || undefined
}
