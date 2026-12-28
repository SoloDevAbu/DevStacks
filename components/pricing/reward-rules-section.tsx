import {
  FREE_LAUNCH_PERCENT,
  REWARDS_ANCHOR,
  REWARD_PLAN,
  REWARD_RULE_TEXTS,
  REWARD_STEPS,
  REWARD_SUMMARY,
  getRewardPrice,
} from "@/constants/rewards"
import { getRewardsStartOrNull } from "@/db/queries/rewards/start"
import { cn } from "@/lib/utils"
import { describeRewardStart } from "@/utils/rewards/text"
import {
  anchorBelowHeader,
  bulletDot,
  bulletItem,
  bulletList,
  monoLabel,
  mutedText,
  pricingSection,
  pricingSectionHeader,
  pricingSectionSubtitle,
  pricingSectionTitle,
  rewardRulesBody,
  rewardStepCell,
  rewardStepGrid,
  rewardStepValue,
} from "@/utils/styles"

export const RewardRulesSection = async () => {
  const startsAt = await getRewardsStartOrNull()
  return (
    <section id={REWARDS_ANCHOR} className={cn(pricingSection, anchorBelowHeader)}>
      <div className={pricingSectionHeader}>
        <div>
          <h2 className={pricingSectionTitle}>Weekly Rewards for Comments</h2>
          <p className={pricingSectionSubtitle}>
            {REWARD_SUMMARY}
            {startsAt && <strong> {describeRewardStart(startsAt)}</strong>}
          </p>
        </div>
      </div>
      <ol className={rewardStepGrid}>
        {REWARD_STEPS.map((percentOff, index) => (
          <li key={percentOff} className={rewardStepCell}>
            <span className={monoLabel}>Week {index + 1}</span>
            <span className={rewardStepValue}>
              {percentOff === FREE_LAUNCH_PERCENT ? "Free" : `${percentOff}% off`}
            </span>
            <span className={mutedText}>
              {percentOff === FREE_LAUNCH_PERCENT
                ? `One ${REWARD_PLAN.name} launch, after our review`
                : `${REWARD_PLAN.name} for ${getRewardPrice(percentOff)}`}
            </span>
          </li>
        ))}
      </ol>
      <div className={rewardRulesBody}>
        <ul className={bulletList}>
          {REWARD_RULE_TEXTS.map((rule) => (
            <li key={rule} className={bulletItem}>
              <span aria-hidden="true" className={bulletDot} />
              <span>{rule}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
