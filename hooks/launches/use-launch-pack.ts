"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { FREE_LAUNCH_LIMIT_KEY } from "@/hooks/launches/use-free-launch-limit"
import { REWARDS_KEY } from "@/hooks/rewards/use-rewards"
import { USER_LISTING_CREDIT_KEY } from "@/hooks/users/use-user-listing-credit"
import { applyPackLaunch, fetchLaunchPack } from "@/lib/api/launches"
import { canKeepPolling } from "@/utils/polling"

const PACK_POLL_MS = 4_000
const PACK_POLL_LIMIT = 15
const LAUNCH_PACK_KEY = ["launch-pack"]

// A buyer can be back from paying before the payment is confirmed, so a return can wait for the pack.
export const useLaunchPack = (
  userId: string | undefined,
  { pollUntilFound = false }: { pollUntilFound?: boolean } = {}
) =>
  useQuery({
    queryKey: [...LAUNCH_PACK_KEY, userId],
    queryFn: fetchLaunchPack,
    staleTime: 30 * 1000,
    refetchInterval: ({ state }) =>
      pollUntilFound &&
      !state.data?.balance &&
      canKeepPolling(state, PACK_POLL_LIMIT)
        ? PACK_POLL_MS
        : false,
  })

export const useApplyPackLaunch = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: applyPackLaunch,
    onSettled: () => {
      const keys = [
        LAUNCH_PACK_KEY,
        USER_LISTING_CREDIT_KEY,
        FREE_LAUNCH_LIMIT_KEY,
        ["launch-availability"],
        ["user-submissions"],
        REWARDS_KEY,
      ]
      keys.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }))
    },
  })
}
