import { FEED_AD_AFTER_ITEMS } from "@/constants/ads"

// A shorter list gets the ad after its last item.
export const getFeedAdIndex = (itemCount: number): number =>
  Math.min(FEED_AD_AFTER_ITEMS, itemCount)

// `turn` is a random number from 0 up to 1, so every booked ad gets an equal share of page views.
export const pickFeedAd = <T>(ads: readonly T[], turn: number): T | null =>
  ads[Math.floor(turn * ads.length)] ?? null
