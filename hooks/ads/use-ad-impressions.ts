"use client"

import { useRef } from "react"
import { useIntersectionObserver } from "@/hooks/shared/use-intersection-observer"
import { recordAdImpression, type ActiveAdDto } from "@/lib/api/ads"

// Impressions count only once the ads are actually on screen, and once per ad.
export const useAdImpressions = (ads: readonly ActiveAdDto[]) => {
  const recordedAdIds = useRef(new Set<string>())

  return useIntersectionObserver({
    enabled: ads.length > 0,
    rootMargin: "0px",
    onIntersect: () => {
      ads.forEach(({ id }) => {
        if (recordedAdIds.current.has(id)) return
        recordedAdIds.current.add(id)
        recordAdImpression(id)
      })
    },
  })
}
