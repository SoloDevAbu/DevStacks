"use client"

import { useEffect } from "react"
import { useQueryClient, type QueryClient } from "@tanstack/react-query"
import { toast } from "@/components/ui/toast"
import {
  getUserInteractionsQueryKey,
  loadUserInteractions,
} from "@/hooks/users/use-user-interactions"
import { trackUpvoteSaved } from "@/lib/analytics/events"
import type { UserInteractionsData } from "@/lib/api/users"
import { cacheInteractions } from "@/utils/cached-interactions"
import { rememberRecentVote } from "@/utils/recent-votes"
import { takePendingVote, type PendingVote } from "@/utils/votes/pending-vote"
import { VOTE_CONFIG, VOTE_ERROR, applyVote } from "@/utils/votes/vote-config"

const castPendingVote = async (
  queryClient: QueryClient,
  userId: string,
  { kind, slug, place }: PendingVote
) => {
  const { votedSlugsField, sendVote, listQueryKey } = VOTE_CONFIG[kind]
  const queryKey = getUserInteractionsQueryKey(userId)

  try {
    // Loaded first, so votes that arrive later can't overwrite this one.
    const interactions = await queryClient.ensureQueryData({
      queryKey,
      queryFn: () => loadUserInteractions(userId),
    })
    if (interactions[votedSlugsField].includes(slug)) {
      toast.info("You already upvoted this")
      return
    }

    const result = await sendVote(slug, true)
    rememberRecentVote(kind, slug, result.count)
    const updated = queryClient.setQueryData<UserInteractionsData>(
      queryKey,
      (old) => old && applyVote(old, kind, slug, result)
    )
    if (updated) cacheInteractions(userId, updated)
    queryClient.invalidateQueries({
      queryKey: listQueryKey,
      refetchType: "none",
    })
    trackUpvoteSaved({ itemType: kind, slug, place })
    toast.success("Your upvote is saved")
  } catch {
    toast.error(VOTE_ERROR.title, VOTE_ERROR.description)
  }
}

// Casts the upvote a visitor clicked before signing in.
export const useResumePendingVote = (userId?: string) => {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!userId) return
    const pendingVote = takePendingVote()
    if (pendingVote) void castPendingVote(queryClient, userId, pendingVote)
  }, [userId, queryClient])
}
