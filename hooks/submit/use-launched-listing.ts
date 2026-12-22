"use client"

import { useQuery } from "@tanstack/react-query"
import { fetchUserSubmissions, type UserSubmissionDto } from "@/lib/api/ads"
import { userSubmissionsKey } from "@/hooks/ads/use-user-submissions"
import type { PaidTier } from "@/constants/plans"
import { canKeepPolling } from "@/utils/polling"
import { isTierUpgrade } from "@/utils/launches/paid-week"

const PLAN_POLL_MS = 3_000
const PLAN_POLL_LIMIT = 20

export const hasReachedTier = (
  listing: Pick<UserSubmissionDto, "tier"> | undefined,
  tier: PaidTier
): boolean => Boolean(listing && !isTierUpgrade(listing.tier, tier))

// The saved listing behind a checkout return. After a payment it is checked again until the
// webhook has applied the plan, because the buyer often gets back first.
export const useLaunchedListing = ({
  itemId,
  awaitTier,
}: {
  itemId: string
  awaitTier?: PaidTier
}) =>
  useQuery({
    queryKey: userSubmissionsKey(true),
    queryFn: () => fetchUserSubmissions(true),
    select: (listings) => listings.find((listing) => listing.id === itemId),
    staleTime: 0,
    refetchInterval: ({ state }) => {
      if (!awaitTier || !canKeepPolling(state, PLAN_POLL_LIMIT)) return false
      const listing = state.data?.find(({ id }) => id === itemId)
      return hasReachedTier(listing, awaitTier) ? false : PLAN_POLL_MS
    },
  })
