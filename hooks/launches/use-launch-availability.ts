"use client"

import { useQuery } from "@tanstack/react-query"
import {
  fetchLaunchAvailability,
  type LaunchAvailabilityResponse,
} from "@/lib/api/launches"

export const useLaunchAvailability = (enabled = true) =>
  useQuery<LaunchAvailabilityResponse>({
    queryKey: ["launch-availability"],
    queryFn: () => fetchLaunchAvailability(),
    enabled,
    staleTime: 30 * 1000,
    refetchOnWindowFocus: true,
  })
