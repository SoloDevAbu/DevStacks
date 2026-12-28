"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { LaunchPackOffer } from "@/components/shared/launch-pack-offer"
import { Button } from "@/components/ui/button"
import { PACK_OFFER_MIN_WAITING } from "@/constants/launch-pack"
import { LAUNCH_FUNNEL_PLACE } from "@/constants/launches"
import { PLANS } from "@/constants/plans"
import { PACK_RETURN_PARAM, ROUTES } from "@/constants/routes"
import { useFreeLaunchLimit } from "@/hooks/launches/use-free-launch-limit"
import { useLaunchPack } from "@/hooks/launches/use-launch-pack"
import { formatLongDate } from "@/utils/date"
import { isFreeLaunch } from "@/utils/launches/pack-text"
import { launchPackRow } from "@/utils/styles"

// The launches left in a maker's pack, or the pack itself for a maker with several launches waiting.
export const LaunchPackNotice = ({ userId }: { userId: string }) => {
  const isReturning = useSearchParams().get(PACK_RETURN_PARAM) === "true"
  const { data: pack } = useLaunchPack(userId, { pollUntilFound: isReturning })
  const { data: limit } = useFreeLaunchLimit(userId)
  const balance = pack?.balance

  if (balance) {
    return (
      <div className={launchPackRow}>
        <p role="status">
          {isFreeLaunch(balance) ? (
            <strong>You earned a free {PLANS[balance.tier].name} launch.</strong>
          ) : (
            <>
              <strong>
                {balance.left} of {balance.total} launches left
              </strong>{" "}
              in your {PLANS[balance.tier].name} pack.
            </>
          )}{" "}
          Use {balance.left === 1 ? "it" : "the next one"} by{" "}
          {formatLongDate(balance.expiresAt)}, for a new launch or to upgrade
          one you have.
        </p>
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href={ROUTES.SUBMIT} />}
        >
          Submit a launch →
        </Button>
      </div>
    )
  }
  if (isReturning || (limit?.waiting ?? 0) < PACK_OFFER_MIN_WAITING) return null
  return <LaunchPackOffer place={LAUNCH_FUNNEL_PLACE.DASHBOARD} showTerms />
}
