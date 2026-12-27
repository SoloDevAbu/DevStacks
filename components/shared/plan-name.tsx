import { VerifiedBadge } from "@/components/shared/verified-badge"
import { PLANS, isPaidTier, type Tier } from "@/constants/plans"
import { cn } from "@/lib/utils"
import { planName } from "@/utils/styles"

interface PlanNameProps {
  tier: Tier
  className?: string
}

export const PlanName = ({ tier, className }: PlanNameProps) => {
  const { name } = PLANS[tier]
  const badgeLabel = `${name} plan badge, shown on your listing`

  return (
    <span className={cn(planName, className)}>
      {name}
      {isPaidTier(tier) && (
        <span role="img" aria-label={badgeLabel} title={badgeLabel}>
          <VerifiedBadge tier={tier} />
        </span>
      )}
    </span>
  )
}
