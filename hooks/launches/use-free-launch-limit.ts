"use client"

import { useQuery } from "@tanstack/react-query"
import { fetchFreeLaunchLimit } from "@/lib/api/launches"

export const FREE_LAUNCH_LIMIT_KEY = ["free-launch-limit"]

export const useFreeLaunchLimit = (userId: string | undefined) =>
  useQuery({
    queryKey: [...FREE_LAUNCH_LIMIT_KEY, userId],
    queryFn: fetchFreeLaunchLimit,
    enabled: Boolean(userId),
    staleTime: 30 * 1000,
  })
