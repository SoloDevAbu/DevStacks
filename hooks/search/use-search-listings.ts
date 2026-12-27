import { useQuery } from "@tanstack/react-query"
import { fetchSearchResults } from "@/lib/api/search"

export const SEARCH_QUERY_KEY = (q: string) => ["search", q]

export const useSearchListings = (q: string) =>
  useQuery({
    queryKey: SEARCH_QUERY_KEY(q),
    queryFn: () => fetchSearchResults(q),
    enabled: q.length > 0,
    staleTime: 60_000,
  })
