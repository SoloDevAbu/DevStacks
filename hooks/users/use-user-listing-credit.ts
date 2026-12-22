"use client"

import { useQuery } from "@tanstack/react-query"
import {
  fetchUserListingCredit,
  type UserListingCreditDto,
} from "@/lib/api/users"
import { canKeepPolling } from "@/utils/polling"

const CREDIT_POLL_MS = 4_000
const CREDIT_POLL_LIMIT = 15
export const CREDIT_POLL_PERIOD_MS = CREDIT_POLL_MS * CREDIT_POLL_LIMIT

export const useUserListingCredit = (
  enabled = true,
  { pollUntilFound = false }: { pollUntilFound?: boolean } = {}
) =>
  useQuery<UserListingCreditDto | null>({
    queryKey: ["user-listing-credit"],
    queryFn: fetchUserListingCredit,
    enabled,
    staleTime: 1000 * 30,
    refetchOnWindowFocus: true,
    refetchInterval: ({ state }) =>
      pollUntilFound &&
      !state.data?.id &&
      canKeepPolling(state, CREDIT_POLL_LIMIT)
        ? CREDIT_POLL_MS
        : false,
  })
