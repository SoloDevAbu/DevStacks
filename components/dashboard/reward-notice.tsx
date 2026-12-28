"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import {
  REWARDS_HREF,
  REWARD_PLAN,
  REWARD_STATUS,
  REWARD_TIER,
  describeReward,
  getRewardPrice,
} from "@/constants/rewards"
import { ROUTES } from "@/constants/routes"
import { useRewards } from "@/hooks/rewards/use-rewards"
import type { HeldRewardDto } from "@/lib/api/rewards"
import { formatLongDate } from "@/utils/date"
import {
  describeDoneWeek,
  describeFirstWeek,
  describeWeekProgress,
} from "@/utils/rewards/text"
import { inlineTextLink, launchPackRow } from "@/utils/styles"

const HeldReward = ({ percentOff, status, expiresAt }: HeldRewardDto) => {
  if (status === REWARD_STATUS.PENDING) {
    return (
      <div className={launchPackRow}>
        <p>
          <strong>You earned {describeReward(percentOff)}.</strong> We are
          reading your comments, and it appears here once we approve it.
        </p>
      </div>
    )
  }
  return (
    <div className={launchPackRow}>
      <p>
        <strong>You have {describeReward(percentOff)}.</strong> Pay{" "}
        {getRewardPrice(percentOff)} instead of {REWARD_PLAN.price}
        {expiresAt && ` by ${formatLongDate(expiresAt)}`}, for a new launch or to
        upgrade one you have.
      </p>
      <Button
        variant="outline"
        nativeButton={false}
        render={<Link href={ROUTES.SUBMIT_ENTRY({ tier: REWARD_TIER })} />}
      >
        Use it on a launch →
      </Button>
    </div>
  )
}

export const RewardNotice = ({ userId }: { userId: string }) => {
  const { data: rewards } = useRewards(userId)
  if (!rewards) return null
  const { held, done, isWeekDone, nextPercent, startsAt } = rewards

  const describeWeek = () => {
    if (startsAt) return describeFirstWeek(startsAt, nextPercent)
    return isWeekDone
      ? describeDoneWeek(nextPercent)
      : describeWeekProgress(done, nextPercent)
  }

  return (
    <>
      {held && <HeldReward {...held} />}
      <div className={launchPackRow}>
        <p>
          <strong>Weekly reward:</strong>{" "}
          {describeWeek()}{" "}
          <Link href={REWARDS_HREF} className={inlineTextLink}>
            How it works
          </Link>
        </p>
        {!isWeekDone && !startsAt && (
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href={ROUTES.HOME} />}
          >
            See this week&apos;s launches →
          </Button>
        )}
      </div>
    </>
  )
}
