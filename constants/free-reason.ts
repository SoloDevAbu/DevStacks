import { PLANS, TIER } from "@/constants/plans"

export const FREE_REASON = {
  PRICE: "price",
  TRY_FIRST: "try_first",
  HAPPY_WITH_DATE: "happy_with_date",
  UNCLEAR_VALUE: "unclear_value",
  PAYMENT_METHOD: "payment_method",
  OTHER: "other",
} as const

export type FreeReason = (typeof FREE_REASON)[keyof typeof FREE_REASON]

const { price } = PLANS[TIER.PREMIUM]

export const FREE_REASON_LABEL: Record<FreeReason, string> = {
  [FREE_REASON.PRICE]: `${price} is too much for me`,
  [FREE_REASON.TRY_FIRST]: "I want to try it free first",
  [FREE_REASON.HAPPY_WITH_DATE]: "I'm happy with my free date",
  [FREE_REASON.UNCLEAR_VALUE]: `I'm not sure what I get for ${price}`,
  [FREE_REASON.PAYMENT_METHOD]: "I couldn't pay with my payment method",
  [FREE_REASON.OTHER]: "Something else",
}

export const FREE_REASONS = Object.values(FREE_REASON)

export const FREE_REASON_DETAILS_MAX = 1000

export const FREE_REASON_ASK_EVERY_DAYS = 30
