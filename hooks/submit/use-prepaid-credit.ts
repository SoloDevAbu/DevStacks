"use client"

import { useCallback, useState } from "react"
import { useSearchParams } from "next/navigation"
import { SUBMIT_PREPAID_PARAMS } from "@/constants/routes"
import { useUserListingCredit } from "@/hooks/users/use-user-listing-credit"
import { getCheckoutReturnStatus } from "@/utils/checkout-status"

// A buyer can return from paying for a credit before the payment webhook has run. Until the credit
// shows up, the form must not offer to charge them again.
export const usePrepaidCredit = (isSignedIn: boolean) => {
  const searchParams = useSearchParams()
  const [isReturning, setIsReturning] = useState(() => {
    const status = getCheckoutReturnStatus(searchParams)
    return (
      searchParams.get(SUBMIT_PREPAID_PARAMS.UNLOCKED) === "true" &&
      searchParams.has(SUBMIT_PREPAID_PARAMS.PAYMENT_ID) &&
      status !== "failed" &&
      status !== "cancelled"
    )
  })
  const { data, isFetching, refetch } = useUserListingCredit(isSignedIn, {
    pollUntilFound: isReturning,
  })
  const credit = data?.id ? data : undefined

  const stopAwaitingCredit = useCallback(() => setIsReturning(false), [])

  return {
    credit,
    creditTier: credit?.tier,
    isAwaitingCredit: isReturning && !credit,
    isCheckingCredit: isFetching,
    checkCredit: () => void refetch(),
    stopAwaitingCredit,
  }
}
