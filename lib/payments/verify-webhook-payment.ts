import type { Payment } from "@/db/schema"
import { AD_PLACEMENT, getAdDodoProductId } from "@/constants/ads"
import { PLANS, getPlanDodoProductId } from "@/constants/plans"
import { parseRewardPayment } from "@/utils/rewards/metadata"
import { z } from "zod"

export interface PaidEventData {
  checkout_session_id?: string | null
  total_amount?: number
  tax?: number | null
  currency?: string
  discount_id?: string | null
  discounts?: unknown[] | null
  product_cart?: Array<{ product_id: string }> | null
}

type ExpectedPayment = Pick<
  Payment,
  | "paymentType"
  | "tier"
  | "amount"
  | "currency"
  | "metadata"
  | "dodoCheckoutSessionId"
>

const paymentMetadataSchema = z.object({
  dodoProductId: z.string().optional(),
  placement: z.enum([AD_PLACEMENT.SIDEBAR, AD_PLACEMENT.FEED]).optional(),
})

const readMetadata = (metadata: string | null) => {
  try {
    return (
      paymentMetadataSchema.safeParse(JSON.parse(metadata ?? "")).data ?? {}
    )
  } catch {
    return {}
  }
}

// The product stored at checkout wins over today's configuration, so swapping a plan's Dodo
// product while a buyer is paying does not reject the sale.
const getExpectedProductId = ({
  paymentType,
  tier,
  amount,
  metadata,
}: ExpectedPayment): string | undefined => {
  const { dodoProductId, placement } = readMetadata(metadata)
  if (dodoProductId) return dodoProductId
  if (paymentType === "ad") {
    return placement ? getAdDodoProductId(placement) : undefined
  }
  // A checkout opened at an older price sold an older product that this row doesn't name. Only our
  // own session, which is checked against the stored amount, may settle it.
  if (!tier || amount !== PLANS[tier].priceInCents) return undefined
  return getPlanDodoProductId(tier)
}

// metadata.paymentId alone proves nothing: Dodo's public payment links let a buyer set it. Only
// the session our server created is trusted. Dodo's cart recovery emails open a new session for a
// real sale, so other sessions are not refused outright but checked without any allowance below.
export const isFromOwnSession = (
  { checkout_session_id }: PaidEventData,
  { dodoCheckoutSessionId }: ExpectedPayment
): boolean =>
  Boolean(dodoCheckoutSessionId) &&
  checkout_session_id === dodoCheckoutSessionId

// Returns why a paid event does not cover the payment, or null when it does.
export const getPaymentProblem = (
  data: PaidEventData,
  payment: ExpectedPayment
): string | null => {
  const paidCurrency = data.currency?.toUpperCase()
  const expectedCurrency = payment.currency.toUpperCase()
  if (paidCurrency !== expectedCurrency) {
    return `expected ${expectedCurrency}, got ${paidCurrency ?? "no currency"}`
  }

  const isOwnSession = isFromOwnSession(data, payment)
  const expectedProduct = getExpectedProductId(payment)
  const boughtProducts = data.product_cart?.map((item) => item.product_id)
  const canCompareProducts = Boolean(expectedProduct && boughtProducts?.length)
  if (
    canCompareProducts
      ? !boughtProducts?.every((id) => id === expectedProduct)
      : !isOwnSession
  ) {
    return `expected product ${expectedProduct ?? "unknown"}, got ${boughtProducts?.join(", ") || "none"}`
  }

  // Checked apart from the total, which includes tax and can hide a small discount.
  const isDiscounted = Boolean(data.discount_id || data.discounts?.length)
  const hasReward = parseRewardPayment(payment.metadata) !== null
  if (isDiscounted && !isOwnSession && !hasReward) {
    return "a discount was used outside our checkout session"
  }

  const paid = data.total_amount ?? 0
  const tax = data.tax ?? 0
  // Tax on top of a lower amount can add up to the full price. Dodo doesn't say whether a price
  // includes its tax; when it does, an honest total is exactly the price.
  const isFullPrice = isOwnSession
    ? paid >= payment.amount
    : paid === payment.amount || paid - tax >= payment.amount
  if (!isFullPrice && !(isDiscounted && isOwnSession)) {
    return `expected ${payment.amount}, got ${paid} ${expectedCurrency} including ${tax} tax`
  }
  return null
}
