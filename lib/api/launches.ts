import { apiClient } from "@/lib/api/axios-instance"
import type { Tier } from "@/constants/plans"
import type {
  ApplyPackLaunchInput,
  ChangeLaunchWeekInput,
  FreeReasonInput,
} from "@/lib/validation/launch"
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

export const changeLaunchWeek = async (input: ChangeLaunchWeekInput): Promise<void> => {
  await apiClient.post("/launches/week", input)
}

export interface LaunchPackBalanceDto {
  nextPaymentId: string
  tier: Tier
  left: number
  total: number
  expiresAt: string
  isReward: boolean
}

export interface LaunchPackStatus {
  isOnSale: boolean
  balance: LaunchPackBalanceDto | null
}

export const fetchLaunchPack = async (): Promise<LaunchPackStatus> => {
  const { data } = await apiClient.get<{ data: LaunchPackStatus }>(
    "/launches/pack"
  )
  return data.data
}

export const applyPackLaunch = async (
  input: ApplyPackLaunchInput
): Promise<void> => {
  await apiClient.post("/launches/pack", input)
}

export const fetchCanAskFreeReason = async (): Promise<boolean> => {
  const { data } = await apiClient.get<{ data: { canAsk: boolean } }>(
    "/launches/free-reason"
  )
  return data.data.canAsk
}

export const saveFreeReason = async (input: FreeReasonInput): Promise<void> => {
  await apiClient.post("/launches/free-reason", input)
}
