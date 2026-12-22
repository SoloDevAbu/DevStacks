import { apiClient } from "@/lib/api/axios-instance"
import type { Blog } from "@/db/schema"
import { STORY_TIME_BUDGET_MS } from "@/constants/blog"
import type { LaunchItemType } from "@/constants/launches"
import type {
  AdStatusUpdateInput,
  RevisionReviewInput,
  StoryPublishInput,
  StoryRegenerateInput,
  SubmissionReviewInput,
} from "@/lib/validation/admin"
import type { ResolveListingClaimInput } from "@/lib/validation/claim"

// These requests wait for the AI model. The client's default timeout would drop the connection
// first, and Cloudflare then cancels the story halfway.
const STORY_REQUEST = { timeout: STORY_TIME_BUDGET_MS.ADMIN + 15_000 }

export const reviewAdminSubmission = async ({
  type,
  id,
  ...review
}: SubmissionReviewInput & { type: LaunchItemType; id: string }) => {
  const { data } = await apiClient.patch<{ success: boolean; blogError?: string }>(
    `/admin/submissions/${type}/${id}`,
    review,
    STORY_REQUEST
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
  payload: StoryPublishInput
): Promise<Blog> => {
  const { data } = await apiClient.post<{ success: boolean; blog: Blog }>(
    "/admin/blogs/publish",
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
