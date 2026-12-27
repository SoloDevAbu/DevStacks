import { SUBMIT_ENTRY_PARAMS } from "@/constants/routes"
import {
  getCheckoutReturnStatus,
  isPaymentUnconfirmed,
} from "@/utils/checkout-status"

export const UPGRADED_PARAM = "upgraded"

export const UPGRADE_RETURN_PARAMS = [
  UPGRADED_PARAM,
  "id",
  SUBMIT_ENTRY_PARAMS.TIER,
] as const

export interface UpgradeReturnNotice {
  type: "success" | "info"
  title: string
  description: string
}

// Checkout adds `upgraded` to the return URL before anything is paid, so only the payment status
// says what happened. Failed and cancelled payments are explained by CheckoutStatusDialog.
export const getUpgradeReturnNotice = (
  params: URLSearchParams,
  afterUpgrade: string
): UpgradeReturnNotice | null => {
  if (params.get(UPGRADED_PARAM) !== "true") return null
  if (getCheckoutReturnStatus(params) === "succeeded") {
    return {
      type: "success",
      title: "Payment received",
      description: `The plan switches on once we confirm the payment. ${afterUpgrade}`,
    }
  }
  if (isPaymentUnconfirmed(params)) {
    return {
      type: "info",
      title: "Payment not confirmed yet",
      description:
        "This can take a few minutes. The plan switches on by itself once we confirm the payment, so please don't pay again.",
    }
  }
  return null
}
