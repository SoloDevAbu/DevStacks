import test from "node:test"
import assert from "node:assert/strict"
import {
  AD_BOOKING_DISCOUNT_IN_CENTS,
  AD_MAX_WEEKS_PER_PRODUCT,
  AD_PLACEMENT,
} from "@/constants/ads"
import { TIER } from "@/constants/plans"
import {
  getAdBonusTier,
  getAdDiscountInCents,
  getNextAdBonus,
} from "@/utils/ads/bonus"
import { getFeedAdIndex, pickFeedAd } from "@/utils/ads/feed-slot"

const { FEED, SIDEBAR } = AD_PLACEMENT
const { FREE, PREMIUM, PREMIUM_PLUS } = TIER

test("feed bookings add Premium at most, sidebar bookings reach Premium+", () => {
  const bonuses = (placement: typeof FEED | typeof SIDEBAR) =>
    Array.from({ length: AD_MAX_WEEKS_PER_PRODUCT }, (_, i) =>
      getAdBonusTier(placement, i + 1)
    )

  assert.deepEqual(bonuses(FEED), [null, null, null, PREMIUM, PREMIUM, PREMIUM])
  assert.deepEqual(bonuses(SIDEBAR), [null, null, null, PREMIUM, PREMIUM, PREMIUM_PLUS])
})

test("the next bonus offered never names Premium+ for the feed", () => {
  assert.equal(getNextAdBonus(FEED, 1)?.tier, PREMIUM)
  assert.equal(getNextAdBonus(FEED, 4), null)
  assert.equal(getNextAdBonus(SIDEBAR, 4)?.tier, PREMIUM_PLUS)
  assert.equal(getNextAdBonus(SIDEBAR, 6), null)
})

test("a listing that already has the plan gets that plan's discount", () => {
  const { HAS_PREMIUM, HAS_PREMIUM_PLUS } = AD_BOOKING_DISCOUNT_IN_CENTS
  assert.equal(getAdDiscountInCents(null, PREMIUM_PLUS), 0)
  assert.equal(getAdDiscountInCents(PREMIUM, FREE), 0)
  assert.equal(getAdDiscountInCents(PREMIUM, PREMIUM), HAS_PREMIUM)
  assert.equal(getAdDiscountInCents(PREMIUM, PREMIUM_PLUS), HAS_PREMIUM)
  assert.equal(getAdDiscountInCents(PREMIUM_PLUS, PREMIUM), HAS_PREMIUM)
  assert.equal(getAdDiscountInCents(PREMIUM_PLUS, PREMIUM_PLUS), HAS_PREMIUM_PLUS)
})

test("the feed ad follows the 3rd launch, or the last one in a shorter list", () => {
  assert.deepEqual([1, 2, 3, 30].map(getFeedAdIndex), [1, 2, 3, 3])
})

test("booked feed ads get equal turns, and an empty week shows none", () => {
  assert.deepEqual([0, 0.34, 0.67, 0.99].map((turn) => pickFeedAd(["a", "b", "c"], turn)), ["a", "b", "c", "c"])
  assert.equal(pickFeedAd([], 0.5), null)
})
