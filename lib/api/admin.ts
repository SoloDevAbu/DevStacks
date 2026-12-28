import { apiClient } from "@/lib/api/axios-instance"
import type { Blog } from "@/db/schema"
import { STORY_TIME_BUDGET_MS } from "@/constants/blog"
import type { LaunchItemType } from "@/constants/launches"
import type {
  AdStatusUpdateInput,
  RefundMarkCloseInput,
  RevisionReviewInput,
  RewardDecisionInput,
  StoryRegenerateInput,
  StoryVersionInput,
  SubmissionReviewInput,
} from "@/lib/validation/admin"
import type { ResolveListingClaimInput } from "@/lib/validation/claim"

// This request waits for the AI model. The client's default timeout would drop the connection
// first, and Cloudflare then cancels the story halfway.
const STORY_REQUEST = { timeout: STORY_TIME_BUDGET_MS.ADMIN + 15_000 }

export const reviewAdminSubmission = async ({
  type,
  id,
  ...review
}: SubmissionReviewInput & { type: LaunchItemType; id: string }) => {
  const { data } = await apiClient.patch<{ success: boolean; needsStory: boolean }>(
    `/admin/submissions/${type}/${id}`,
    review
  )
  return data
}

export const reviewAdminRevision = async ({
  id,
  ...review
}: RevisionReviewInput & { id: string }) => {
  const { data } = await apiClient.patch<{ success: boolean }>(
    `/admin/edits/${id}`,
    review
  )
  return data
}

export const updateAdminAdStatus = async ({
  id,
  status,
}: AdStatusUpdateInput & { id: string }) => {
  const { data } = await apiClient.patch<{ success: boolean }>(`/admin/ads/${id}`, {
    status,
  })
  return data
}

export const closeAdminRefundMark = async (payload: RefundMarkCloseInput) => {
  const { data } = await apiClient.post<{ success: boolean; closed: boolean }>(
    "/admin/payments/refund-marks/close",
    payload
  )
  return data
}

export const regenerateAdminBlog = async (
  payload: StoryRegenerateInput
): Promise<Blog> => {
  const { data } = await apiClient.post<{ success: boolean; blog: Blog }>(
    "/admin/blogs/regenerate",
    payload,
    STORY_REQUEST
  )
  return data.blog
}

export const publishAdminBlog = async (
  payload: StoryVersionInput
): Promise<Blog> => {
  const { data } = await apiClient.post<{ success: boolean; blog: Blog }>(
    "/admin/blogs/publish",
    payload
  )
  return data.blog
}

export const moveAdminBlogToReview = async (
  payload: StoryVersionInput
): Promise<Blog> => {
  const { data } = await apiClient.post<{ success: boolean; blog: Blog }>(
    "/admin/blogs/review",
    payload
  )
  return data.blog
}

export const resolveAdminClaimApi = async ({
  id,
  ...payload
}: ResolveListingClaimInput & { id: string }) => {
  const { data } = await apiClient.patch<{ success: boolean }>(
    `/admin/claims/${id}`,
    payload
  )
  return data
}

export const decideAdminReward = async ({
  id,
  decision,
}: RewardDecisionInput & { id: string }) => {
  const { data } = await apiClient.patch<{ success: boolean }>(
    `/admin/rewards/${id}`,
    { decision }
  )
  return data
}

export const removeAdminComment = async ({
  itemType,
  id,
}: {
  itemType: LaunchItemType
  id: string
}) => {
  const { data } = await apiClient.delete<{
    success: boolean
    cancelledRewards: number
  }>(`/admin/comments/${itemType}/${id}`)
  return data
}
