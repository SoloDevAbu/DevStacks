import { ITEM_KIND, type ItemKind } from "@/constants/items"
import { setProductLike } from "@/lib/api/products"
import { setToolUpvote } from "@/lib/api/tools"
import type { UserInteractionsData, VoteResult } from "@/lib/api/users"

interface VoteConfig {
  votedSlugsField: "likedProductSlugs" | "upvotedToolSlugs"
  countsField: "productLikeCounts" | "toolUpvoteCounts"
  sendVote: (slug: string, voted: boolean) => Promise<VoteResult>
  listQueryKey: readonly string[]
}

export const VOTE_CONFIG: Record<ItemKind, VoteConfig> = {
  [ITEM_KIND.PRODUCT]: {
    votedSlugsField: "likedProductSlugs",
    countsField: "productLikeCounts",
    sendVote: setProductLike,
    listQueryKey: ["products"],
  },
  [ITEM_KIND.TOOL]: {
    votedSlugsField: "upvotedToolSlugs",
    countsField: "toolUpvoteCounts",
    sendVote: setToolUpvote,
    listQueryKey: ["tools"],
  },
}

export const VOTE_ERROR = {
  title: "Your upvote wasn't saved",
  description: "Please check your connection and try again.",
} as const

export const applyVote = (
  interactions: UserInteractionsData,
  kind: ItemKind,
  slug: string,
  { voted, count }: VoteResult
): UserInteractionsData => {
  const { votedSlugsField, countsField } = VOTE_CONFIG[kind]
  const votedSlugs = interactions[votedSlugsField]
  return {
    ...interactions,
    [votedSlugsField]: voted
      ? [...new Set([...votedSlugs, slug])]
      : votedSlugs.filter((votedSlug) => votedSlug !== slug),
    [countsField]: { ...interactions[countsField], [slug]: count },
  }
}
