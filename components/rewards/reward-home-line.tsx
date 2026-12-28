import Link from "next/link"
import { REWARDS_HREF, REWARD_SUMMARY } from "@/constants/rewards"
import { inlineTextLink, rewardHomeLine } from "@/utils/styles"

export const RewardHomeLine = () => (
  <p className={rewardHomeLine}>
    {REWARD_SUMMARY}{" "}
    <Link href={REWARDS_HREF} className={inlineTextLink}>
      How it works
    </Link>
  </p>
)
