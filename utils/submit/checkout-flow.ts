import { isPaidTier, TIER, type Tier } from "@/constants/plans"
import { ROUTES } from "@/constants/routes"
import type { LaunchWeekSlot } from "@/lib/api/launches"

export const getSubmitTier = (
  pickedTier: Tier | null | undefined,
  creditTier: Tier | undefined,
  urlTier: string | null
): Tier =>
  pickedTier ?? creditTier ?? (isPaidTier(urlTier) ? urlTier : TIER.FREE)

export const getSubmitEntryUrl = ({
  type,
  tier,
  resumeSchedule,
}: {
  type?: "tool" | "product"
  tier: string | null
  resumeSchedule?: boolean
}): string => {
  const params = new URLSearchParams()
  if (type) params.set("type", type)
  if (isPaidTier(tier)) params.set("tier", tier)
  if (resumeSchedule) params.set("resume", "schedule")
  return params.size ? `${ROUTES.SUBMIT}?${params}` : ROUTES.SUBMIT
}

export const isSelectedFreeWeekFull = (
  weeks:
    | readonly Pick<LaunchWeekSlot, "isoYear" | "isoWeek" | "isFreeFull">[]
    | undefined,
  year?: number,
  week?: number
): boolean =>
  weeks?.some(
    (slot) => slot.isoYear === year && slot.isoWeek === week && slot.isFreeFull
  ) ?? false

export const getLaunchPaymentPath = (
  choice: "free" | "pay" | "credit",
  freeWeekFull: boolean
) => {
  if (choice === "free") return freeWeekFull ? "blocked" : "submit-free"
  if (choice === "credit") return "submit-credit"
  return freeWeekFull ? "prepay-credit" : "submit-then-pay"
}
