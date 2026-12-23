import { TIER, TIER_ORDER, type Tier } from "@/constants/plans"
import { highestTier, isTierUpgrade } from "@/utils/launches/paid-week"
import { parseMetadata } from "@/utils/payments/metadata"
import { z } from "zod"

// What a settled payment did to its listing's plan, kept on the payment so a refund takes back only
// that. unpaidTier is the plan the listing held without paying, such as a claimed catalog listing.
const planGrantSchema = z.object({
  granted: z.boolean(),
  unpaidTier: z.enum(TIER_ORDER),
})

export type PlanGrant = z.infer<typeof planGrantSchema>

interface PaidPlan {
  tier: Tier | null
  metadata: string | null
}

export const NO_PLAN_GRANTED: PlanGrant = {
  granted: false,
  unpaidTier: TIER.FREE,
}

// Null for payments settled before grants were recorded.
export const parsePlanGrant = (metadata: string | null): PlanGrant | null =>
  planGrantSchema.safeParse(parseMetadata(metadata).planGrant).data ?? null

export const withPlanGrant = (
  metadata: string | null,
  planGrant: PlanGrant
): string => JSON.stringify({ ...parseMetadata(metadata), planGrant })

const highestPaidTier = (paid: PaidPlan[]): Tier =>
  highestTier(
    ...paid
      .filter(({ metadata }) => parsePlanGrant(metadata)?.granted !== false)
      .map(({ tier }) => tier)
  )

export const findUnpaidTier = (current: Tier, others: PaidPlan[]): Tier =>
  isTierUpgrade(highestPaidTier(others), current)
    ? current
    : highestTier(
        ...others.map(
          ({ metadata }) => parsePlanGrant(metadata)?.unpaidTier ?? null
        )
      )

export const findTierAfterRefund = (
  current: Tier,
  refunded: PaidPlan,
  others: PaidPlan[]
): Tier => {
  // A plan above everything paid for was given later, so no refund can take it.
  if (isTierUpgrade(highestPaidTier([refunded, ...others]), current)) {
    return current
  }
  return highestTier(
    highestPaidTier(others),
    parsePlanGrant(refunded.metadata)?.unpaidTier ?? null
  )
}
