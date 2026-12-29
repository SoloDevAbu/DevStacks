import { STORY_WORDS } from "@/constants/blog"
import { LAUNCH_HORIZON_WEEKS } from "@/constants/launches"
import { PAID_PLACEMENT_DAYS, PAID_PLACEMENT_SCOPE } from "@/constants/placement"
import { ROUTES } from "@/constants/routes"

export const TIER = {
  FREE: "free",
  PREMIUM: "premium",
  PREMIUM_PLUS: "premium+",
} as const

export type Tier = (typeof TIER)[keyof typeof TIER]

export const PRICING = {
  FREE: "Free",
  FREEMIUM: "Freemium",
  PAID: "Paid",
  OPEN_SOURCE: "Open Source",
} as const

export type Pricing = (typeof PRICING)[keyof typeof PRICING]

export interface PricingOption {
  id: string
  label: string
  pricingKey?: Pricing
  dotColor?: string
}

export const PRICING_OPTIONS: PricingOption[] = [
  { id: "all", label: "All Pricing" },
  {
    id: PRICING.OPEN_SOURCE,
    label: "Open Source",
    pricingKey: PRICING.OPEN_SOURCE,
    dotColor: "bg-blue-500",
  },
  {
    id: PRICING.FREEMIUM,
    label: "Freemium",
    pricingKey: PRICING.FREEMIUM,
    dotColor: "bg-emerald-500",
  },
  {
    id: PRICING.PAID,
    label: "Paid",
    pricingKey: PRICING.PAID,
    dotColor: "bg-indigo-500",
  },
  {
    id: PRICING.FREE,
    label: "Free",
    pricingKey: PRICING.FREE,
    dotColor: "bg-teal-500",
  },
]

export const PRICING_COLORS: Record<Pricing, string> = {
  [PRICING.FREE]: "bg-emerald-100/50 text-emerald-700",
  [PRICING.FREEMIUM]: "bg-green-100/50 text-green-700",
  [PRICING.PAID]: "bg-indigo-100/50 text-indigo-700",
  [PRICING.OPEN_SOURCE]: "bg-blue-100/50 text-blue-700",
}

export type PlanConfig = {
  id: Tier
  name: string
  price: string
  priceInCents: number
  period: string
  tagline: string
  badgeLabel: string
  badgeClass: string
  popular: boolean
  ctaText: string
  ctaHref: string
  features: string[]
  // The two or three points shown where makers choose a plan. The pricing page lists all features.
  highlights: string[]
}

// Checkout accepts only the weeks the picker lists.
export const PAID_WEEK_CHOICE = `any of the next ${LAUNCH_HORIZON_WEEKS} launch weeks`

// The link is never a paid feature: selling or trading it would break Google's link spam rules.
export const LISTING_LINK_RULE =
  "Every approved listing gets the same dofollow link, whatever its plan. It can't be bought, and no badge is needed."

export const formatPrice = (priceInCents: number): string =>
  `$${(priceInCents / 100).toFixed(priceInCents % 100 === 0 ? 0 : 2)}`

// The label is derived from the charged amount, so the two can't drift apart.
const planPrice = (priceInCents: number) => ({
  price: formatPrice(priceInCents),
  priceInCents,
})

const PREMIUM_NAME = "Premium"

export const PLANS: Record<Tier, PlanConfig> = {
  [TIER.FREE]: {
    id: TIER.FREE,
    name: "Community",
    ...planPrice(0),
    period: "free forever",
    tagline: "Standard listing- no card required.",
    badgeLabel: "Community",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    popular: false,
    ctaText: "Launch for free",
    ctaHref: ROUTES.SUBMIT,
    features: [
      "Standard listing queue",
      "Permanent product listing - stays live forever",
      "Public product page with a dofollow link to your site",
      "Upvotes, comments & maker dashboard",
      "Launch analytics & performance tracking",
      "AI-powered submission form prefill",
    ],
    highlights: [
      "A week with free spots left",
      "Permanent listing",
    ],
  },
  [TIER.PREMIUM]: {
    id: TIER.PREMIUM,
    name: PREMIUM_NAME,
    ...planPrice(1500),
    period: "one-time",
    tagline: `Launch in ${PAID_WEEK_CHOICE}, with a verified badge, promoted placement for ${PAID_PLACEMENT_DAYS} days and an AI-written launch story.`,
    badgeLabel: "Verified",
    badgeClass: "bg-blue-100 text-blue-700 border-blue-200",
    popular: true,
    ctaText: "Launch with Premium",
    ctaHref: ROUTES.SUBMIT,
    features: [
      "Everything in Community",
      `Choose ${PAID_WEEK_CHOICE}`,
      "Verified Blue Check badge",
      `Promoted ${PAID_PLACEMENT_SCOPE}`,
      `AI-written launch story of about ${STORY_WORDS.STANDARD} words on our blog`,
    ],
    highlights: [
      `Any of the next ${LAUNCH_HORIZON_WEEKS} weeks, full or not`,
      "Launch story on our blog",
      `Promoted placement for ${PAID_PLACEMENT_DAYS} days`,
    ],
  },
  [TIER.PREMIUM_PLUS]: {
    id: TIER.PREMIUM_PLUS,
    name: "Premium+",
    ...planPrice(2900),
    period: "one-time",
    tagline: `Shown before ${PREMIUM_NAME} listings for ${PAID_PLACEMENT_DAYS} days, with a longer launch story that our team reviews.`,
    badgeLabel: "Partner",
    badgeClass: "bg-amber-100 text-amber-700 border-amber-200",
    popular: false,
    ctaText: "Launch with Premium+",
    ctaHref: ROUTES.SUBMIT,
    features: [
      `Everything in ${PREMIUM_NAME}`,
      `Shown before ${PREMIUM_NAME} listings: first ${PAID_PLACEMENT_SCOPE}`,
      `Longer launch story of ${STORY_WORDS.IN_DEPTH.toLocaleString("en-US")} words or more, written with AI and reviewed by our team before it is published`,
      `Story listed before ${PREMIUM_NAME} stories on our blog`,
      "Gold verified badge instead of the blue one",
    ],
    highlights: [
      `Everything in ${PREMIUM_NAME}`,
      `Shown before ${PREMIUM_NAME} listings`,
      "Longer story, reviewed by our team",
    ],
  },
}

// Read on each call: a missing product must stop only that plan's checkout, never a build or a page.
export const getPlanDodoProductId = (tier: Tier): string | undefined => {
  if (tier === TIER.PREMIUM) return process.env.DODO_PRODUCT_PREMIUM_LISTING
  if (tier === TIER.PREMIUM_PLUS) {
    return process.env.DODO_PRODUCT_PREMIUM_PLUS_LISTING_29
  }
  return undefined
}

export type PaidTier = Exclude<Tier, typeof TIER.FREE>

export const PAID_TIERS: readonly PaidTier[] = [TIER.PREMIUM, TIER.PREMIUM_PLUS]

export const isPaidTier = (tier?: string | null): tier is PaidTier =>
  PAID_TIERS.includes(tier as PaidTier)

export const TIER_ORDER: readonly Tier[] = [TIER.FREE, TIER.PREMIUM, TIER.PREMIUM_PLUS]

// Premium comes first, and Free is next to it so their launch dates can be compared.
export const TIER_CHOICE_ORDER: readonly Tier[] = [
  TIER.PREMIUM,
  TIER.FREE,
  TIER.PREMIUM_PLUS,
]

export const getPlanPrice = (tier: Tier): number => PLANS[tier].priceInCents / 100

// Free listings keep one screenshot and none of the paid SEO/AI fields, on create and on edit.
export const FREE_TIER_MAX_IMAGES = 1

export const PAID_ONLY_LISTING_FIELDS = [
  "metaTitle",
  "metaDescription",
  "aiContext",
  "geoTarget",
  "asoCategory",
  "keywords",
] as const
