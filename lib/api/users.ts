import { apiClient } from "@/lib/api/axios-instance"
import type { Tier } from "@/constants/plans"
import type { LaunchItemType } from "@/constants/launches"
import type { LaunchPackBalanceDto } from "@/lib/api/launches"
import type { ListingPremiumFields } from "@/utils/submit/premium-fields"

export type UserInteractionsData = {
  upvotedToolSlugs: string[]
  toolUpvoteCounts: Record<string, number>
  bookmarkedToolIds: string[]
  bookmarkedToolSlugs: string[]
  likedProductSlugs: string[]
  productLikeCounts: Record<string, number>
  bookmarkedProductIds: string[]
  bookmarkedProductSlugs: string[]
}

export type VoteResult = {
  voted: boolean
  count: number
}

export const fetchUserInteractions = async (
  userId?: string
): Promise<UserInteractionsData> => {
  const { data } = await apiClient.get("/users/interactions", {
    params: userId ? { userId } : {},
  })
  return data.data
}

export type CheckUsernameResponse = {
  available: boolean
  isCurrent?: boolean
  message?: string
}

export const checkUsernameAvailability = async (
  username: string
): Promise<CheckUsernameResponse> => {
  const { data } = await apiClient.get<CheckUsernameResponse>(
    "/users/check-username",
    {
      params: { username },
    }
  )
  return data
}

export interface UserListingCreditDto {
  id: string
  tier: Tier
  pack: LaunchPackBalanceDto | null
}

export const fetchUserListingCredit = async (): Promise<UserListingCreditDto | null> => {
  const { data } = await apiClient.get<{ data: UserListingCreditDto | null }>(
    "/users/credits"
  )
  return data.data
}

export const fetchListingPremiumFields = async (
  type: LaunchItemType,
  slug: string
): Promise<ListingPremiumFields> => {
  const { data } = await apiClient.get<{ data: ListingPremiumFields }>(
    `/users/submissions/${type}/${encodeURIComponent(slug)}`
  )
  return data.data
}
