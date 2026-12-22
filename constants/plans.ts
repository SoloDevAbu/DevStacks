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
  dodoProductId?: string
}

export const PERMANENT_DOFOLLOW_FEATURE = "Permanent dofollow link"

export const PLANS: Record<Tier, PlanConfig> = {
  [TIER.FREE]: {
    id: TIER.FREE,
    name: "Community",
    price: "$0",
    priceInCents: 0,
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
      "Public product page - nofollow link by default, Do-Follow while the LaunchNests badge stays active on your site",
      "Upvotes, comments & maker dashboard",
      "Launch analytics & performance tracking",
      "AI-powered submission form prefill",
    ],
  },
  [TIER.PREMIUM]: {
    id: TIER.PREMIUM,
    name: "Premium",
    price: "$15",
    priceInCents: 1500,
    period: "one-time",
    tagline: `Launch in any upcoming week. Get verified, priority placement for ${PAID_PLACEMENT_DAYS} days, and a dedicated AI-written blog.`,
    badgeLabel: "Verified",
    badgeClass: "bg-blue-100 text-blue-700 border-blue-200",
    popular: true,
    ctaText: "Launch with Premium",
    ctaHref: ROUTES.SUBMIT,
    dodoProductId: process.env.DODO_PRODUCT_PREMIUM_LISTING,
    features: [
      "Everything in Community",
      "Choose any upcoming launch week",
      "Verified Blue Check badge",
      PERMANENT_DOFOLLOW_FEATURE,
      `Priority ${PAID_PLACEMENT_SCOPE}`,
      "Dedicated AI-written launch profile",
      "Featured placement in the blog section",
    ],
  },
  [TIER.PREMIUM_PLUS]: {
    id: TIER.PREMIUM_PLUS,
    name: "Premium+",
    price: "$19",
    priceInCents: 1900,
    period: "one-time",
    tagline: `Get top placement for ${PAID_PLACEMENT_DAYS} days and a featured story.`,
    badgeLabel: "Partner",
    badgeClass: "bg-amber-100 text-amber-700 border-amber-200",
    popular: false,
    ctaText: "Launch with Premium+",
    ctaHref: ROUTES.SUBMIT,
    dodoProductId: process.env.DODO_PRODUCT_PREMIUM_PLUS_LISTING,
    features: [
      "Everything in Premium",
      `Top ${PAID_PLACEMENT_SCOPE} (shown first)`,
      "Exclusive Gold Shimmer badge",
      "Featured at the top of the blog section",
      "Priority Support",
    ],
  },
}

export const getPlanDodoProductId = (tier: Tier): string | undefined => {
  const plan = PLANS[tier]
  return (
    plan?.dodoProductId ||
    (tier === TIER.PREMIUM
      ? process.env.DODO_PRODUCT_PREMIUM_LISTING
      : tier === TIER.PREMIUM_PLUS
        ? process.env.DODO_PRODUCT_PREMIUM_PLUS_LISTING
        : undefined)
  )
}

export type PaidTier = Exclude<Tier, typeof TIER.FREE>

export const PAID_TIERS: readonly PaidTier[] = [TIER.PREMIUM, TIER.PREMIUM_PLUS]

export const isPaidTier = (tier?: string | null): tier is PaidTier =>
  PAID_TIERS.includes(tier as PaidTier)

export const TIER_ORDER: readonly Tier[] = [TIER.FREE, TIER.PREMIUM, TIER.PREMIUM_PLUS]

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
