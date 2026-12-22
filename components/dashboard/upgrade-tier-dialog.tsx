"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { UpgradeWeekField } from "@/components/shared/upgrade-week-field"
import { TierOptions } from "@/components/submit/tier-options"
import { PAID_PLACEMENT_SCOPE } from "@/constants/placement"
import {
  PAID_TIERS,
  PLANS,
  TIER,
  isPaidTier,
  type PaidTier,
  type Tier,
} from "@/constants/plans"
import { LAUNCH_FUNNEL_PLACE, type LaunchItemType } from "@/constants/launches"
import { useUpgradeWeek } from "@/hooks/launches/use-upgrade-week"
import { useCheckout } from "@/hooks/payments/use-checkout"
import { trackLaunchFunnel } from "@/lib/analytics/events"
import { isTierUpgrade } from "@/utils/launches/paid-week"
import type { ListingSchedule } from "@/utils/launches/week-choice"
import { buildListingCheckout } from "@/utils/submit/listing-checkout"
import { readPendingLaunch } from "@/utils/submit/pending-launch"

interface UpgradeTierDialogProps {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  item: ListingSchedule & {
    id: string
    name: string
    tier: Tier
    itemType: LaunchItemType
  }
}

export const UpgradeTierDialog = ({
  isOpen,
  onOpenChange,
  item,
}: UpgradeTierDialogProps) => {
  const availableTiers = PAID_TIERS.filter((tier) =>
    isTierUpgrade(item.tier, tier)
  )
  const [selectedTier, setSelectedTier] = useState<PaidTier>(
    availableTiers[0] ?? TIER.PREMIUM_PLUS
  )
  const { week, setPickedWeek } = useUpgradeWeek(item)
  const checkout = useCheckout()
  const plan = PLANS[selectedTier]

  const handleUpgrade = () => {
    trackLaunchFunnel("launch_paid_click", {
      itemType: item.itemType,
      tier: selectedTier,
      week,
      place: LAUNCH_FUNNEL_PLACE.DASHBOARD,
    })
    checkout.mutate(
      buildListingCheckout({
        tier: selectedTier,
        itemType: item.itemType,
        itemId: item.id,
        wantedWeek: week,
        // Paid-only fields from an abandoned checkout are saved by the result dialog on /submit.
        returnToSubmit: readPendingLaunch(item.id) !== null,
      })
    )
  }

  if (availableTiers.length === 0) return null

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto font-sans sm:max-w-lg">
        <DialogHeader className="pr-8 text-left">
          <DialogTitle className="text-lg font-bold text-slate-900">
            Upgrade {item.name}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-slate-600">
            Now on {PLANS[item.tier].name}. Paid plans add a permanent Do-Follow
            link, a verified badge, an AI-written launch story and promoted{" "}
            {PAID_PLACEMENT_SCOPE}. You pay the full price of the plan once.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <TierOptions
            value={selectedTier}
            onChange={(tier) => isPaidTier(tier) && setSelectedTier(tier)}
            tiers={availableTiers}
            variant="dialog"
            idPrefix={`upgrade-${item.id}`}
          />
          <UpgradeWeekField
            id={`upgrade-week-${item.id}`}
            listing={item}
            week={week}
            onSelectWeek={setPickedWeek}
            tier={selectedTier}
            itemType={item.itemType}
            place={LAUNCH_FUNNEL_PLACE.DASHBOARD}
          />
        </div>

        <DialogFooter className="mt-2">
          <Button
            type="button"
            size="lg"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={checkout.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="lg"
            onClick={handleUpgrade}
            disabled={checkout.isPending}
          >
            {checkout.isPending && <Spinner className="size-3.5" />}
            Pay {plan.price} for {plan.name}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
