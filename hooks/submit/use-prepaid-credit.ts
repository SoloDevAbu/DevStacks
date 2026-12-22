"use client"

import { useCallback, useState } from "react"
import { useSearchParams } from "next/navigation"
import { SUBMIT_PREPAID_PARAMS } from "@/constants/routes"
import { useWaitPeriod } from "@/hooks/shared/use-wait-period"
import {
  CREDIT_POLL_PERIOD_MS,
  useUserListingCredit,
} from "@/hooks/users/use-user-listing-credit"
import { dropUrlParams } from "@/utils/submit/entry"
import { getCheckoutReturnStatus } from "@/utils/checkout-status"

// A buyer can return from paying for a credit before the payment webhook has run. Until the credit
// shows up, the form must not offer to charge them again.
export const usePrepaidCredit = (isSignedIn: boolean) => {
  const searchParams = useSearchParams()
  const [isReturning, setIsReturning] = useState(() => {
    const status = getCheckoutReturnStatus(searchParams)
    // The payment id leaves the address when the payment dialog is closed, so it can't decide this.
    return (
      searchParams.get(SUBMIT_PREPAID_PARAMS.UNLOCKED) === "true" &&
      status !== "failed" &&
      status !== "cancelled"
    )
  })
  const { data, isFetching, refetch } = useUserListingCredit(isSignedIn, {
    pollUntilFound: isReturning,
  })
  const credit = data?.id ? data : undefined

  const isAwaitingCredit = isReturning && !credit
  const { isWaiting } = useWaitPeriod(CREDIT_POLL_PERIOD_MS)

  const stopAwaitingCredit = useCallback(() => {
    setIsReturning(false)
    dropUrlParams(Object.values(SUBMIT_PREPAID_PARAMS))
  }, [])

  return {
    credit,
    creditTier: credit?.tier,
    isAwaitingCredit,
    // The payment may have failed without ever returning a final status.
    canStopAwaitingCredit: isAwaitingCredit && !isWaiting,
    isCheckingCredit: isFetching,
    checkCredit: () => void refetch(),
    stopAwaitingCredit,
  }
}
