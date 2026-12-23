import { TIER, TIER_ORDER, type Tier } from "@/constants/plans"
import type { SubmitDraftPayload } from "@/utils/submit/draft"

// A hand-typed ?tier=premium+ arrives with a space, because "+" means a space in a query string.
export const parseTierParam = (value: string | null): Tier | null => {
  const tier = value?.replace(/ $/, "+")
  return TIER_ORDER.find((known) => known === tier) ?? null
}

// Until the maker picks a plan, a prepaid credit decides it, then a ?tier= link, then Free.
export const getSubmitTier = ({
  pickedTier,
  creditTier,
  linkedTier,
}: {
  pickedTier: Tier | null
  creditTier?: Tier
  linkedTier: Tier | null
}): Tier => pickedTier ?? creditTier ?? linkedTier ?? TIER.FREE

// The link was opened after the draft was saved, so its plan is the newer choice.
export const getRestoredTier = ({
  linkedTier,
  draft,
}: {
  linkedTier: Tier | null
  draft: Pick<SubmitDraftPayload, "pickedTier">
}): Tier | null => linkedTier ?? draft.pickedTier

export const dropUrlParams = (keys: readonly string[]) => {
  const url = new URL(window.location.href)
  if (!keys.some((key) => url.searchParams.has(key))) return
  keys.forEach((key) => url.searchParams.delete(key))
  window.history.replaceState(null, "", url.toString())
}
