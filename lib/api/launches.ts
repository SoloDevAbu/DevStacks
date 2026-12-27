import { apiClient } from "@/lib/api/axios-instance"
import type { BookFreeWeekInput } from "@/lib/validation/launch"
import type { FreeLaunchLimit } from "@/utils/launches/free-limit"
import type { FeedItem } from "@/components/shared/feed-card"

export const fetchWeeklyPremiumLaunches = async (
  year?: number,
  week?: number
): Promise<FeedItem[]> => {
  const params = year !== undefined && week !== undefined ? { year, week } : {}
  const { data } = await apiClient.get<FeedItem[]>("/launches/premium", {
    params,
  })
  return data
}

export interface PreviousWeekWinnersResponse {
  year: number
  week: number
  weekLabel: string
  dateRange: string
  winners: FeedItem[]
}

export const fetchPreviousWeekWinners =
  async (): Promise<PreviousWeekWinnersResponse> => {
    const { data } =
      await apiClient.get<PreviousWeekWinnersResponse>("/launches/winners")
    return data
  }

export interface LaunchWeekSlot {
  isoYear: number
  isoWeek: number
  startDate: string
  endDate: string
  weekLabel: string
  dateRange: string
  freeSlotsUsed: number
  freeSlotsRemaining: number
  isFreeFull: boolean
}

export interface LaunchAvailabilityResponse {
  weeks: LaunchWeekSlot[]
}

export const fetchLaunchAvailability =
  async (): Promise<LaunchAvailabilityResponse> => {
    const { data } = await apiClient.get<{ data: LaunchAvailabilityResponse }>(
      "/launches/availability"
    )
    return data.data
  }

export const fetchFreeLaunchLimit = async (): Promise<FreeLaunchLimit> => {
  const { data } = await apiClient.get<{ data: FreeLaunchLimit }>(
    "/launches/free-limit"
  )
  return data.data
}

export const bookFreeWeek = async (input: BookFreeWeekInput): Promise<void> => {
  await apiClient.post("/launches/free-week", input)
}
