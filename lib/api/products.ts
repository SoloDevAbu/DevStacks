import { apiClient } from "@/lib/api/axios-instance"
import type { PostedComment } from "@/lib/api/rewards"
import type { VoteResult } from "@/lib/api/users"
import {
  toListingUpdateResult,
  type EditedListing,
} from "@/lib/api/listing-update"

export type ProductListParams = {
  q?: string
  category?: string
  tag?: string
  platform?: string
  pricing?: string
  tier?: string
  page?: number
  limit?: number
  sortBy?: "likes" | "upvotes" | "recent" | "views"
}

export const fetchProducts = async (params: ProductListParams = {}) => {
  const { data } = await apiClient.get("/products", { params })
  return data.data
}

export const submitProduct = async (payload: Record<string, unknown>) => {
  const { data } = await apiClient.post("/products", payload)
  return data.data
}

export const setProductLike = async (
  slug: string,
  liked: boolean
): Promise<VoteResult> => {
  const { data } = await apiClient.post(`/products/${slug}/like`, { liked })
  return { voted: data.data.liked, count: data.data.likesCount }
}

export const toggleProductBookmark = async (slug: string, userId: string) => {
  const { data } = await apiClient.post(`/products/${slug}/bookmark`, {
    userId,
  })
  return data.data as { action: "added" | "removed" }
}

export const fetchProductComments = async (slug: string) => {
  const { data } = await apiClient.get(`/products/${slug}/comments`)
  return data.data
}

export const submitProductComment = async (
  slug: string,
  payload: { userId?: string; body: string }
): Promise<PostedComment> => {
  const { data } = await apiClient.post<PostedComment>(`/products/${slug}/comments`, payload)
  return data
}

export const updateProductApi = async (
  slug: string,
  payload: Record<string, unknown>
) => {
  const { data } = await apiClient.patch(`/products/${slug}`, payload)
  return toListingUpdateResult<EditedListing>(data)
}

export const deleteProductApi = async (slug: string) => {
  const { data } = await apiClient.delete(`/products/${slug}`)
  return data.data
}
