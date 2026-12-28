import { ITEM_KIND, type ItemKind } from "@/constants/items"

export const VOTE_LABEL = {
  VOTE: "Upvote",
  VOTED: "Upvoted",
} as const

// Where an upvote was clicked, reported with the upvote events.
export const VOTE_PLACE = {
  LIST: "list",
  DETAIL: "detail",
  AFTER_COMMENT: "after_comment",
} as const

export type VotePlace = (typeof VOTE_PLACE)[keyof typeof VOTE_PLACE]

export const SIGN_IN_REASON = {
  UPVOTE: "upvote",
  COMMENT: "comment",
  OTHER: "other",
} as const

export type SignInReason = (typeof SIGN_IN_REASON)[keyof typeof SIGN_IN_REASON]

export const PENDING_VOTE_STORAGE_KEY = "launchnests:pending-vote:v1"
export const PENDING_VOTE_TTL_MS = 10 * 60 * 1000

export const SIGN_IN_TO_VOTE: Record<
  ItemKind,
  { title: string; description: string }
> = {
  [ITEM_KIND.PRODUCT]: {
    title: "Sign in to upvote",
    description:
      "Continue with Google and your upvote for this product is saved automatically.",
  },
  [ITEM_KIND.TOOL]: {
    title: "Sign in to upvote",
    description:
      "Continue with Google and your upvote for this tool is saved automatically.",
  },
}
