import { SUBMIT_ENTRY_PARAMS, SUBMIT_LAUNCH_PARAMS } from "@/constants/routes"
import { isPaidTier, type PaidTier } from "@/constants/plans"
import { parseTierParam } from "@/utils/submit/entry"

export type CheckoutReturnStatus = "succeeded" | "failed" | "cancelled"

interface ReadableParams {
  get: (name: string) => string | null
}

// The payment provider appends `status` (and sometimes `error`) to the return URL.
export const getCheckoutReturnStatus = (
  params: ReadableParams
): CheckoutReturnStatus | null => {
  const status = params.get("status")?.toLowerCase()
  if (status === "succeeded" || status === "success") return "succeeded"
  if (status === "failed" || status === "failure" || params.get("error"))
    return "failed"
  if (status === "cancelled" || status === "canceled") return "cancelled"
  return null
}

// The plan a listing checkout was for. Its return URL names it; an ad checkout's doesn't.
export const getPurchasedTier = (params: ReadableParams): PaidTier | null => {
  const tier = parseTierParam(
    params.get(SUBMIT_LAUNCH_PARAMS.TIER) ??
      params.get(SUBMIT_ENTRY_PARAMS.TIER)
  )
  return isPaidTier(tier) ? tier : null
}

export const CHECKOUT_RETURN_PARAMS = ["status", "payment_id", "error"] as const

// Some payment methods settle after the buyer is back, and return a status like "processing" or
// none at all. The money may still arrive, so the buyer must not be asked to pay again.
export const isPaymentUnconfirmed = (params: ReadableParams): boolean =>
  Boolean(params.get("payment_id")) && getCheckoutReturnStatus(params) === null
