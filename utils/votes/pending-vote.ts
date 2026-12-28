import type { ItemKind } from "@/constants/items"
import {
  PENDING_VOTE_STORAGE_KEY,
  PENDING_VOTE_TTL_MS,
  type VotePlace,
} from "@/constants/votes"

export interface PendingVote {
  kind: ItemKind
  slug: string
  place: VotePlace
}

// Google sign-in leaves the site, so the upvote that started it waits here until the visitor is back.
export const savePendingVote = (
  { kind, slug, place }: PendingVote,
  now = Date.now()
): void => {
  try {
    sessionStorage.setItem(
      PENDING_VOTE_STORAGE_KEY,
      JSON.stringify({ kind, slug, place, at: now })
    )
  } catch {
    // Storage can be blocked. The visitor then has to upvote again after signing in.
  }
}

export const clearPendingVote = (): void => {
  try {
    sessionStorage.removeItem(PENDING_VOTE_STORAGE_KEY)
  } catch {
    // Nothing was stored if storage is unavailable.
  }
}

// Removes the vote as it reads it, so a reload can't cast it twice.
export const takePendingVote = (now = Date.now()): PendingVote | null => {
  try {
    const stored = JSON.parse(
      sessionStorage.getItem(PENDING_VOTE_STORAGE_KEY) ?? "null"
    ) as (PendingVote & { at: number }) | null
    clearPendingVote()
    if (!stored || now - stored.at > PENDING_VOTE_TTL_MS) return null
    return { kind: stored.kind, slug: stored.slug, place: stored.place }
  } catch {
    return null
  }
}
