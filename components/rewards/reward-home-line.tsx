import Link from "next/link"
import { REWARDS_HREF, REWARD_SUMMARY } from "@/constants/rewards"
import { getRewardsStartOrNull } from "@/db/queries/rewards/start"
import { describeRewardStart } from "@/utils/rewards/text"
import { inlineTextLink, rewardHomeLine } from "@/utils/styles"

export const RewardHomeLine = async () => {
  const startsAt = await getRewardsStartOrNull()
  return (
    <p className={rewardHomeLine}>
      {REWARD_SUMMARY}{" "}
      {startsAt && <strong>{describeRewardStart(startsAt)} </strong>}
      <Link href={REWARDS_HREF} className={inlineTextLink}>
        How it works
      </Link>
    </p>
  )
}
