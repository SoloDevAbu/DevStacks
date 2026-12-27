import { apiClient } from "@/lib/api/axios-instance"
import type { SearchListing } from "@/db/queries/search/listings"

export interface SearchResults {
  tools: SearchListing[]
  products: SearchListing[]
}

export const fetchSearchResults = async (q: string): Promise<SearchResults> => {
  const { data } = await apiClient.get("/search", { params: { q } })
  return data.data
}
