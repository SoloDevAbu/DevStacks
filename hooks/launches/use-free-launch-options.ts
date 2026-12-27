"use client"

import { useFreeLaunchLimit } from "@/hooks/launches/use-free-launch-limit"
import { useLaunchAvailability } from "@/hooks/launches/use-launch-availability"
import { getEarliestWeeks, getFreeBlockNote } from "@/utils/launches/free-limit"

// What a maker can book now: the earliest free and paid weeks, and why Free is closed if it is.
export const useFreeLaunchOptions = (userId: string | undefined) => {
  const { data: availability, refetch: refreshAvailability } =
    useLaunchAvailability()
  const { data: limit, refetch: refreshLimit } = useFreeLaunchLimit(userId)
  const earliest = availability?.weeks.length
    ? getEarliestWeeks(availability.weeks)
    : null

  return {
    weeks: availability?.weeks,
    earliest,
    freeBlockNote: getFreeBlockNote({ limit, earliest }),
    refresh: () => {
      void refreshAvailability()
      if (userId) void refreshLimit()
    },
  }
}
