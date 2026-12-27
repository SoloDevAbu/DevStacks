import {
  AD_BONUSES,
  AD_BOOKING_DISCOUNT_IN_CENTS,
  type AdBonus,
  type AdPlacement,
} from "@/constants/ads"
import { TIER, type Tier } from "@/constants/plans"

export const getAdBonusTier = (
  placement: AdPlacement,
  weekCount: number
): Tier | null =>
  AD_BONUSES[placement].findLast(({ minWeeks }) => weekCount >= minWeeks)
    ?.tier ?? null

export const getNextAdBonus = (
  placement: AdPlacement,
  weekCount: number
): AdBonus | null =>
  AD_BONUSES[placement].find(({ minWeeks }) => weekCount < minWeeks) ?? null

// A listing that already has the plan a booking adds gets money off instead.
export const getAdDiscountInCents = (
  bonusTier: Tier | null,
  currentTier: Tier | null
): number => {
  if (!bonusTier || !currentTier || currentTier === TIER.FREE) return 0
  return currentTier === TIER.PREMIUM_PLUS && bonusTier === TIER.PREMIUM_PLUS
    ? AD_BOOKING_DISCOUNT_IN_CENTS.HAS_PREMIUM_PLUS
    : AD_BOOKING_DISCOUNT_IN_CENTS.HAS_PREMIUM
}
