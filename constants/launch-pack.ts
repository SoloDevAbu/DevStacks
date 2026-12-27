import { PLANS, TIER, formatPrice } from "@/constants/plans"

const LAUNCHES = 5
const PRICE_IN_CENTS = 4900
const PLAN = PLANS[TIER.PREMIUM]

export const LAUNCH_PACK = {
  tier: TIER.PREMIUM,
  launches: LAUNCHES,
  validMonths: 12,
  priceInCents: PRICE_IN_CENTS,
  price: formatPrice(PRICE_IN_CENTS),
  savings: formatPrice(PLAN.priceInCents * LAUNCHES - PRICE_IN_CENTS),
  name: `${LAUNCHES} ${PLAN.name} launches`,
  ctaText: `Get ${LAUNCHES} launches`,
} as const

export const LAUNCH_PACK_OFFER = `Launching more than one? Get ${LAUNCH_PACK.name} for ${LAUNCH_PACK.price} and save ${LAUNCH_PACK.savings}.`

export const LAUNCH_PACK_TERMS = `Use them for any products or tools within ${LAUNCH_PACK.validMonths} months.`

// Makers with at least this many free launches waiting are shown the pack in their dashboard.
export const PACK_OFFER_MIN_WAITING = 2

// Read on each call. The pack is offered only where its Dodo product is set.
export const getPackDodoProductId = (): string | undefined =>
  process.env.DODO_PRODUCT_PREMIUM_PACK || undefined
