"use client"

import { useState } from "react"
import { PLANS, type Tier } from "@/constants/plans"
import {
  REWARD_STATUS,
  REWARD_TIER,
  REWARD_UNAVAILABLE_CODE,
  getRewardPrice,
} from "@/constants/rewards"
import { useRewards } from "@/hooks/rewards/use-rewards"
import { useSession } from "@/lib/auth/client"
import { ApiError } from "@/lib/api/axios-instance"

// The price a signed-in maker pays for a plan, with the weekly reward they hold taken off.
export const useRewardPrice = (tier: Tier) => {
  const { data: session } = useSession()
  const { data } = useRewards(session?.user.id)
  const [isRefused, setIsRefused] = useState(false)

  const held = data?.held
  const reward =
    held?.status === REWARD_STATUS.ACTIVE && tier === REWARD_TIER && !isRefused
      ? held
      : null

  return {
    price: reward ? getRewardPrice(reward.percentOff) : PLANS[tier].price,
    percentOff: reward?.percentOff ?? null,
    rewardId: reward?.id,
    // A discount the server refuses is dropped, so the next click pays the full price shown.
    handleCheckoutError: (error: unknown) => {
      if (error instanceof ApiError && error.code === REWARD_UNAVAILABLE_CODE) {
        setIsRefused(true)
      }
    },
  }
}
