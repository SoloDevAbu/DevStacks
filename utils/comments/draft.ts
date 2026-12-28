import type { ItemKind } from "@/constants/items"
import { COMMENT_DRAFT_STORAGE_PREFIX } from "@/constants/comments"

const getKey = (kind: ItemKind, slug: string) =>
  `${COMMENT_DRAFT_STORAGE_PREFIX}:${kind}:${slug}`

// Google sign-in leaves the site, so a comment written before it waits here.
export const saveCommentDraft = (
  kind: ItemKind,
  slug: string,
  text: string
): void => {
  try {
    sessionStorage.setItem(getKey(kind, slug), text)
  } catch {
    // Storage can be blocked. The comment then has to be written again.
  }
}

export const readCommentDraft = (kind: ItemKind, slug: string): string => {
  try {
    return sessionStorage.getItem(getKey(kind, slug)) ?? ""
  } catch {
    return ""
  }
}

export const clearCommentDraft = (kind: ItemKind, slug: string): void => {
  try {
    sessionStorage.removeItem(getKey(kind, slug))
  } catch {
    // Nothing was stored if storage is unavailable.
  }
}
