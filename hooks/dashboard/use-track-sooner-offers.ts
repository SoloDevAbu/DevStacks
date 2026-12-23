"use client"

import { useEffect, useRef } from "react"
import { LAUNCH_FUNNEL_PLACE, type LaunchItemType } from "@/constants/launches"
import { TIER } from "@/constants/plans"
import type { SubmitWeek } from "@/constants/routes"
import { trackLaunchFunnel } from "@/lib/analytics/events"

// Counts each offer in a dashboard list once per visit, however often the list is filtered or
// refreshed.
export const useTrackSoonerOffers = (
  listings: readonly { id: string; soonerWeek: SubmitWeek | null }[],
  itemType: LaunchItemType
) => {
  const counted = useRef(new Set<string>())

  useEffect(() => {
    listings.forEach(({ id, soonerWeek }) => {
      if (!soonerWeek || counted.current.has(id)) return
      counted.current.add(id)
      trackLaunchFunnel("sooner_offer_shown", {
        itemType,
        tier: TIER.PREMIUM,
        week: soonerWeek,
        place: LAUNCH_FUNNEL_PLACE.DASHBOARD,
      })
    })
  }, [listings, itemType])
}
