"use client"

import { useQuery } from "@tanstack/react-query"
import { fetchRewards } from "@/lib/api/rewards"

export const REWARDS_KEY = ["rewards"]

export const useRewards = (userId: string | undefined) =>
  useQuery({
    queryKey: [...REWARDS_KEY, userId],
    queryFn: fetchRewards,
    enabled: Boolean(userId),
    staleTime: 30 * 1000,
    // Every price shown without it is still right, so a failed read isn't worth more requests.
    retry: false,
  })
