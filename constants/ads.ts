import { TIER, type Tier } from "@/constants/plans"

export const AD_PLACEMENT = {
  SIDEBAR: "sidebar",
  FEED: "feed",
} as const

export type AdPlacement = (typeof AD_PLACEMENT)[keyof typeof AD_PLACEMENT]

export const AD_STATUS = {
  PENDING_PAYMENT: "pending_payment",
  ACTIVE: "active",
  PAUSED: "paused",
  EXPIRED: "expired",
  REJECTED: "rejected",
} as const

export type AdStatus = (typeof AD_STATUS)[keyof typeof AD_STATUS]

export const AD_PRICING = {
  [AD_PLACEMENT.SIDEBAR]: {
    pricePerWeek: 15,
    pricePerWeekInCents: 1500,
    label: "Right Sidebar",
  },
  [AD_PLACEMENT.FEED]: {
    pricePerWeek: 9,
    pricePerWeekInCents: 900,
    label: "Discovery Feed",
  },
} as const

export const AD_SLOTS_PER_WEEK = 3

export const AD_MAX_WEEKS_PER_PRODUCT = 6

export const AD_TIER_BONUS = {
  PREMIUM_THRESHOLD: 4,
  PREMIUM_PLUS_THRESHOLD: 6,
} as const

export interface AdBonus {
  minWeeks: number
  tier: Tier
}

// The plan a booking adds to the advertised listing, from the fewest weeks to the most. A feed week
// costs less, so the feed never includes Premium+.
export const AD_BONUSES: Record<AdPlacement, readonly AdBonus[]> = {
  [AD_PLACEMENT.SIDEBAR]: [
    { minWeeks: AD_TIER_BONUS.PREMIUM_THRESHOLD, tier: TIER.PREMIUM },
    { minWeeks: AD_TIER_BONUS.PREMIUM_PLUS_THRESHOLD, tier: TIER.PREMIUM_PLUS },
  ],
  [AD_PLACEMENT.FEED]: [
    { minWeeks: AD_TIER_BONUS.PREMIUM_THRESHOLD, tier: TIER.PREMIUM },
  ],
}

// The feed ad comes after this many launches, so it takes the 4th row.
export const FEED_AD_AFTER_ITEMS = 3

export const AD_LABEL = "Sponsored"

export const DEFAULT_AD_CTA = "Learn More"

// Taken off an ad booking when the listing already has the plan the booking would add. These are ad
// discounts, deliberately set apart from the plan prices in constants/plans.ts.
export const AD_BOOKING_DISCOUNT_IN_CENTS = {
  HAS_PREMIUM: 1500,
  HAS_PREMIUM_PLUS: 1900,
} as const

export const AD_HOLD_DURATION_MINUTES = 5

export const AD_TRACKING_RATE_LIMIT = {
  IMPRESSION_WINDOW_MS: 30 * 60 * 1000,
  CLICK_WINDOW_MS: 60 * 1000,
  CHECKOUT_WINDOW_MS: 60 * 1000,
  CHECKOUT_MAX_ATTEMPTS: 10,
} as const

export const getAdDodoProductId = (
  placement: AdPlacement
): string | undefined => {
  if (placement === AD_PLACEMENT.SIDEBAR) {
    return process.env.DODO_PRODUCT_SIDEBAR_AD_WEEKLY
  }
  if (placement === AD_PLACEMENT.FEED) {
    return process.env.DODO_PRODUCT_FEED_AD_WEEKLY
  }
  return undefined
}

// The states an admin may move an ad into, keyed by the state it is in now.
export const ADMIN_AD_TRANSITIONS: Partial<Record<AdStatus, readonly AdStatus[]>> = {
  [AD_STATUS.ACTIVE]: [AD_STATUS.PAUSED, AD_STATUS.REJECTED],
  [AD_STATUS.PAUSED]: [AD_STATUS.ACTIVE, AD_STATUS.REJECTED],
  [AD_STATUS.PENDING_PAYMENT]: [AD_STATUS.REJECTED],
}

export const ADMIN_AD_TARGET_STATUSES = [
  AD_STATUS.ACTIVE,
  AD_STATUS.PAUSED,
  AD_STATUS.REJECTED,
] as const

export const AD_STATUS_LABEL: Record<AdStatus, string> = {
  pending_payment: "Awaiting payment",
  active: "Active",
  paused: "Paused",
  expired: "Expired",
  rejected: "Rejected",
}

export const ADMIN_AD_ACTION_LABEL: Partial<Record<AdStatus, string>> = {
  active: "Reactivate",
  paused: "Pause",
  rejected: "Reject",
}
