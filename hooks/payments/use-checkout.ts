"use client"

import { useMutation } from "@tanstack/react-query"
import { initiateCheckout, type CheckoutResponse } from "@/lib/api/payments"
import type { CheckoutRequestInput } from "@/lib/validation/payment"
import { LAUNCH_PACK } from "@/constants/launch-pack"
import { getPlanPrice } from "@/constants/plans"
import { toast } from "@/components/ui/toast"
import {
  trackBeginCheckout,
  type BeginCheckoutParams,
} from "@/lib/analytics/events"

const describeCheckout = (
  checkout: CheckoutRequestInput
): BeginCheckoutParams => {
  const { paymentType } = checkout
  if (paymentType === "ad") {
    const { placement } = checkout
    return { paymentType, placement, itemName: `Ad Sponsorship (${placement})` }
  }
  if (paymentType === "pack") {
    const { name, tier, priceInCents } = LAUNCH_PACK
    return { paymentType, tier, itemName: name, value: priceInCents / 100 }
  }
  const { tier } = checkout
  return {
    paymentType,
    tier,
    itemName: `Listing Upgrade (${tier})`,
    value: getPlanPrice(tier),
  }
}

export const useCheckout = () => {
  return useMutation<CheckoutResponse, Error, CheckoutRequestInput>({
    mutationFn: (payload: CheckoutRequestInput) => initiateCheckout(payload),
    onSuccess: (data, variables) => {
      if (data.checkoutUrl) {
        trackBeginCheckout({ currency: "USD", ...describeCheckout(variables) })
        window.location.href = data.checkoutUrl
      }
    },
    onError: (error) => {
      toast.error(
        "Checkout Error",
        error.message || "Failed to initiate payment session. Please try again."
      )
    },
  })
}
