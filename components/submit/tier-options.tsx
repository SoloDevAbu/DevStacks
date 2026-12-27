"use client"

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { PlanName } from "@/components/shared/plan-name"
import { PLANS, TIER, TIER_CHOICE_ORDER, type Tier } from "@/constants/plans"
import { cn } from "@/lib/utils"
import {
  describeEarliestLaunch,
  type EarliestWeeks,
} from "@/utils/launches/free-limit"
import {
  submitTierFullWidthGrid,
  submitTierFullWidthColumn,
  submitTierDialogGrid,
  submitTierDialogCard,
  submitTierDisabled,
  tierAccentText,
  tierHighlightDot,
  tierLaunchDate,
} from "@/utils/styles"

interface TierOptionsProps {
  value: Tier | null
  onChange: (tier: Tier) => void
  creditTier?: Tier
  tiers?: readonly Tier[]
  // Leave out where the launch week is chosen or explained another way.
  earliest?: EarliestWeeks | null
  isFreeBlocked?: boolean
  variant?: "section" | "dialog"
  idPrefix: string
}

export const TierOptions = ({
  value,
  onChange,
  creditTier,
  tiers = TIER_CHOICE_ORDER,
  earliest,
  isFreeBlocked = false,
  variant = "section",
  idPrefix,
}: TierOptionsProps) => {
  const isDialog = variant === "dialog"

  return (
    <RadioGroup
      value={value}
      onValueChange={(next) => onChange(next as Tier)}
      aria-label="Launch tier"
      className={isDialog ? submitTierDialogGrid : submitTierFullWidthGrid}
    >
      {tiers.map((tier) => {
        const plan = PLANS[tier]
        const isSelected = value === tier
        const hasCredit = creditTier === tier
        const itemId = `${idPrefix}-tier-${tier}`
        const isDisabled = isFreeBlocked && tier === TIER.FREE

        return (
          <Label
            key={tier}
            htmlFor={itemId}
            className={cn(
              "items-stretch leading-normal",
              isDialog
                ? submitTierDialogCard(isSelected, tier)
                : submitTierFullWidthColumn(isSelected, tier),
              isDisabled && submitTierDisabled
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <PlanName
                    tier={tier}
                    className={cn("text-sm", tierAccentText[tier])}
                  />
                  <Badge variant="outline" className={plan.badgeClass}>
                    {hasCredit ? "Credit ready" : plan.badgeLabel}
                  </Badge>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span
                    className={cn(
                      "font-extrabold",
                      isDialog ? "text-lg" : "text-2xl",
                      tierAccentText[tier]
                    )}
                  >
                    {hasCredit ? "Paid" : plan.price}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    / {plan.period}
                  </span>
                </div>
              </div>
              <RadioGroupItem
                id={itemId}
                value={tier}
                disabled={isDisabled}
                className="mt-1"
              />
            </div>

            {earliest && (
              <p className={tierLaunchDate}>
                {describeEarliestLaunch(tier, earliest)}
              </p>
            )}

            <ul className="flex flex-col gap-1.5 text-xs text-slate-600">
              {plan.highlights.map((feature) => (
                <li key={feature} className="flex items-start gap-2">
                  <span aria-hidden="true" className={tierHighlightDot[tier]} />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </Label>
        )
      })}
    </RadioGroup>
  )
}
