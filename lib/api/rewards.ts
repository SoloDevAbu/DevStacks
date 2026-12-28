import { apiClient } from "@/lib/api/axios-instance"
import type { CommentVerdict, RewardStatus } from "@/constants/rewards"
import type { CommentItem } from "@/types/entities"

interface RewardProgressDto {
  done: number
  isWeekDone: boolean
  nextPercent: number
}

export interface CommentRewardDto extends RewardProgressDto {
  verdict: CommentVerdict
  earnedPercent: number | null
}

export interface PostedComment {
  data: CommentItem
  // Null for a launch from another week, or before rewards start.
  reward: CommentRewardDto | null
}

export interface HeldRewardDto {
  id: string
  percentOff: number
  status: RewardStatus
  expiresAt: string | null
}

export interface RewardStateDto extends RewardProgressDto {
  // Null once rewards are running.
  startsAt: string | null
  held: HeldRewardDto | null
}

export const fetchRewards = async (): Promise<RewardStateDto> => {
  const { data } = await apiClient.get<{ data: RewardStateDto }>("/rewards")
  return data.data
}
