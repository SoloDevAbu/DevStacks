import { apiClient } from "@/lib/api/axios-instance"
import type { ActiveListingMatch } from "@/db/queries/listings/check-url"
import type { ClaimReason } from "@/constants/claims"
import type { LaunchItemType } from "@/constants/launches"

export interface CheckListingUrlResponse {
  exists: boolean
  normalizedUrl: string
  listing: ActiveListingMatch | null
}

export interface SubmitListingClaimPayload {
  itemType: LaunchItemType
  itemId: string
  websiteUrl: string
  reporterEmail: string
  reason: ClaimReason
  proofDetails: string
  turnstileToken?: string
}

export const checkListingUrl = async (
  url: string
): Promise<CheckListingUrlResponse> => {
  const { data } = await apiClient.get<CheckListingUrlResponse>(
    "/listings/check-url",
    {
      params: { url },
    }
  )
  return data
}

export const submitListingClaim = async (
  payload: SubmitListingClaimPayload
) => {
  const { data } = await apiClient.post<{ success: boolean }>(
    "/listings/claim",
    payload
  )
  return data
}
