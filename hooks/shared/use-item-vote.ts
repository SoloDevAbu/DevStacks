"use client"

import { ITEM_KIND, type ItemKind } from "@/constants/items"
import {
  SIGN_IN_REASON,
  SIGN_IN_TO_VOTE,
  type VotePlace,
} from "@/constants/votes"
import { useAuthModal } from "@/hooks/auth/use-auth-modal"
import { useVoteToggle } from "@/hooks/shared/use-vote-toggle"
import { useUserInteractions } from "@/hooks/users/use-user-interactions"
import { trackUpvoteClick } from "@/lib/analytics/events"
import { useSession } from "@/lib/auth/client"

interface ItemVoteOptions {
  kind: ItemKind
  slug: string
  serverCount: number
  place: VotePlace
}

export const useItemVote = ({
  kind,
  slug,
  serverCount,
  place,
}: ItemVoteOptions) => {
  const { data: session } = useSession()
  const { openAuthModal } = useAuthModal()
  const { toggle } = useVoteToggle(kind, slug)
  const { isProductLiked, isToolUpvoted, getProductLikes, getToolUpvotes } =
    useUserInteractions()

  const isProduct = kind === ITEM_KIND.PRODUCT
  const isVoted = isProduct ? isProductLiked(slug) : isToolUpvoted(slug)
  const count = isProduct
    ? getProductLikes(slug, serverCount)
    : getToolUpvotes(slug, serverCount)

  const handleVote = () => {
    const userId = session?.user?.id
    if (!isVoted) {
      trackUpvoteClick({
        itemType: kind,
        slug,
        place,
        isSignedIn: Boolean(userId),
      })
    }
    if (userId) {
      toggle(userId, count, place)
      return
    }
    openAuthModal({
      ...SIGN_IN_TO_VOTE[kind],
      reason: SIGN_IN_REASON.UPVOTE,
      pendingVote: { kind, slug, place },
    })
  }

  return { isVoted, count, handleVote }
}
