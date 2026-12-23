"use client"

import { useQuery } from "@tanstack/react-query"
import { fetchWeeklyPremiumLaunches } from "@/lib/api/launches"
import type { FeedItem } from "@/components/shared/feed-card"

export const useWeeklyPremiumLaunches = ({
  year,
  week,
  enabled = true,
}: {
  year?: number
  week?: number
  enabled?: boolean
} = {}) =>
  useQuery<FeedItem[]>({
    queryKey: ["weekly-premium-launches", year, week],
    queryFn: () => fetchWeeklyPremiumLaunches(year, week),
    enabled,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  })
