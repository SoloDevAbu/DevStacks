"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "@/components/ui/toast"
import type { ItemKind } from "@/constants/items"
import type { VotePlace } from "@/constants/votes"
import { trackUpvoteSaved } from "@/lib/analytics/events"
import type { UserInteractionsData, VoteResult } from "@/lib/api/users"
import {
  getUserInteractionsQueryKey,
  loadUserInteractions,
} from "@/hooks/users/use-user-interactions"
import { cacheInteractions } from "@/utils/cached-interactions"
import { rememberRecentVote } from "@/utils/recent-votes"
import { VOTE_CONFIG, VOTE_ERROR, applyVote } from "@/utils/votes/vote-config"

interface VoteVariables {
  userId: string
  voted: boolean
  displayedCount: number
  place: VotePlace
}

export const useVoteToggle = (kind: ItemKind, slug: string) => {
  const { votedSlugsField, countsField, sendVote, listQueryKey } =
    VOTE_CONFIG[kind]
  const queryClient = useQueryClient()
  const mutationKey = ["vote", kind, slug]

  const writeVote = (userId: string, result: VoteResult) => {
    const updated = queryClient.setQueryData<UserInteractionsData>(
      getUserInteractionsQueryKey(userId),
      (old) => old && applyVote(old, kind, slug, result)
    )
    if (updated) cacheInteractions(userId, updated)
  }

  // While another click on this item is queued, its optimistic state is the newest one.
  const isLastInQueue = () => queryClient.isMutating({ mutationKey }) === 1

  const { mutate } = useMutation({
    mutationKey,
    // Clicks on one item must reach the server in order, or an earlier click could win.
    scope: { id: mutationKey.join(":") },
    mutationFn: ({ voted }: VoteVariables) => sendVote(slug, voted),
    onMutate: async ({ userId, voted, displayedCount }) => {
      const queryKey = getUserInteractionsQueryKey(userId)
      await queryClient.cancelQueries({ queryKey })

      const previous = queryClient.getQueryData<UserInteractionsData>(queryKey)
      const currentCount = previous?.[countsField][slug] ?? displayedCount
      writeVote(userId, {
        voted,
        count: Math.max(currentCount + (voted ? 1 : -1), 0),
      })

      return { previous }
    },
    onSuccess: (result, { userId, voted, place }) => {
      if (voted) trackUpvoteSaved({ itemType: kind, slug, place })
      rememberRecentVote(kind, slug, result.count)
      if (isLastInQueue()) writeVote(userId, result)
    },
    onError: (_error, { userId }, context) => {
      toast.error(VOTE_ERROR.title, VOTE_ERROR.description)
      if (isLastInQueue() && context?.previous) {
        queryClient.setQueryData(
          getUserInteractionsQueryKey(userId),
          context.previous
        )
      }
    },
    onSettled: (_data, error, { userId }) => {
      if (!isLastInQueue()) return

      queryClient.invalidateQueries({
        queryKey: listQueryKey,
        refetchType: "none",
      })
      if (error) {
        queryClient.invalidateQueries({
          queryKey: getUserInteractionsQueryKey(userId),
        })
      }
    },
  })

  const toggle = async (
    userId: string,
    displayedCount: number,
    place: VotePlace
  ) => {
    const queryKey = getUserInteractionsQueryKey(userId)

    try {
      // A click's direction is unknown until the user's votes have loaded. This reads the cache
      // rather than render state so a fast second click sees the first one.
      const interactions = await queryClient.ensureQueryData({
        queryKey,
        queryFn: () => loadUserInteractions(userId),
      })

      mutate({
        userId,
        voted: !interactions[votedSlugsField].includes(slug),
        displayedCount,
        place,
      })
    } catch {
      toast.error(VOTE_ERROR.title, VOTE_ERROR.description)
    }
  }

  return { toggle }
}
