"use client"

import { useQuery } from "@tanstack/react-query"
import { fetchUserSubmissions, type UserSubmissionDto } from "@/lib/api/ads"

export const userSubmissionsKey = (includePending: boolean) => [
  "user-submissions",
  { includePending },
]

export const useUserSubmissions = (includePending = false, enabled = true) =>
  useQuery<UserSubmissionDto[]>({
    queryKey: userSubmissionsKey(includePending),
    queryFn: () => fetchUserSubmissions(includePending),
    enabled,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
  })
