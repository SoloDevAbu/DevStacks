"use client"

import { useQuery } from "@tanstack/react-query"
import {
  fetchPreviousWeekWinners,
  type PreviousWeekWinnersResponse,
} from "@/lib/api/launches"

export const usePreviousWeekWinners = () =>
  useQuery<PreviousWeekWinnersResponse>({
    queryKey: ["previous-week-winners"],
    queryFn: fetchPreviousWeekWinners,
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  })
