import { apiClient } from "@/lib/api/axios-instance"
import type { PostedComment } from "@/lib/api/rewards"
import type { VoteResult } from "@/lib/api/users"
import type { DbTool } from "@/types/entities"
import {
  toListingUpdateResult,
  type EditedListing,
} from "@/lib/api/listing-update"

export type ToolListParams = {
  q?: string
  category?: string
  tag?: string
  platform?: string
  pricing?: string
  tier?: string
  page?: number
  limit?: number
  sortBy?: "upvotes" | "builds" | "recent" | "views"
}

export const fetchTools = async (
  params: ToolListParams = {}
): Promise<DbTool[]> => {
  const { data } = await apiClient.get("/tools", { params })
  return (data.data ?? []) as DbTool[]
}

export const fetchTool = async (slug: string) => {
  const { data } = await apiClient.get(`/tools/${slug}`)
  return data.data
}

export const setToolUpvote = async (
  slug: string,
  upvoted: boolean
): Promise<VoteResult> => {
  const { data } = await apiClient.post(`/tools/${slug}/upvote`, { upvoted })
  return { voted: data.data.upvoted, count: data.data.upvotesCount }
}

export const toggleToolBookmark = async (slug: string, userId: string) => {
  const { data } = await apiClient.post(`/tools/${slug}/bookmark`, { userId })
  return data.data as { action: "added" | "removed" }
}

export const submitTool = async (payload: unknown) => {
  const { data } = await apiClient.post("/tools", payload)
  return data.data as DbTool
}

export const fetchToolComments = async (slug: string) => {
  const { data } = await apiClient.get(`/tools/${slug}/comments`)
  return data.data
}

export const submitToolComment = async (
  slug: string,
  payload: { body: string }
): Promise<PostedComment> => {
  const { data } = await apiClient.post<PostedComment>(`/tools/${slug}/comments`, payload)
  return data
}

export const updateToolApi = async (
  slug: string,
  payload: Record<string, unknown>
) => {
  const { data } = await apiClient.patch(`/tools/${slug}`, payload)
  return toListingUpdateResult<EditedListing>(data)
}

export const deleteToolApi = async (slug: string) => {
  const { data } = await apiClient.delete(`/tools/${slug}`)
  return data.data
}
