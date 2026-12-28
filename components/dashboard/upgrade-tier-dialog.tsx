"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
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
import { RewardPriceNote } from "@/components/rewards/reward-price-note"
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
import type { SubmitWeek } from "@/constants/routes"
import { useUpgradeWeek } from "@/hooks/launches/use-upgrade-week"
import {
  useApplyPackLaunch,
  useLaunchPack,
} from "@/hooks/launches/use-launch-pack"
import { useRewardPrice } from "@/hooks/rewards/use-reward-price"
import { useSession } from "@/lib/auth/client"
import { toast } from "@/components/ui/toast"
import { useCheckout } from "@/hooks/payments/use-checkout"
import { trackLaunchFunnel } from "@/lib/analytics/events"
import { isTierUpgrade } from "@/utils/launches/paid-week"
import {
  formatWeekDates,
  isSameWeek,
  type ListingSchedule,
} from "@/utils/launches/week-choice"
import { buildListingCheckout } from "@/utils/submit/listing-checkout"
import { describePackUse } from "@/utils/launches/pack-text"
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
  // The earlier week this was opened for. It is only preselected; the maker can pick another.
  offeredWeek?: SubmitWeek | null
}

export const UpgradeTierDialog = ({
  isOpen,
  onOpenChange,
  item,
  offeredWeek = null,
}: UpgradeTierDialogProps) => {
  const availableTiers = PAID_TIERS.filter((tier) =>
    isTierUpgrade(item.tier, tier)
  )
  const [selectedTier, setSelectedTier] = useState<PaidTier>(
    availableTiers[0] ?? TIER.PREMIUM_PLUS
  )
  const { week, setPickedWeek } = useUpgradeWeek(item, offeredWeek)
  const checkout = useCheckout()
  const rewardPrice = useRewardPrice(selectedTier)
  const router = useRouter()
  const { data: session } = useSession()
  const { data: pack } = useLaunchPack(session?.user.id)
  const packLaunch = useApplyPackLaunch()
  const balance = pack?.balance?.tier === selectedTier ? pack.balance : null
  const isBusy = checkout.isPending || packLaunch.isPending
  const plan = PLANS[selectedTier]

  const funnel = {
    itemType: item.itemType,
    tier: selectedTier,
    place: LAUNCH_FUNNEL_PLACE.DASHBOARD,
  }

  const handleOpenChange = (open: boolean) => {
    if (!open && offeredWeek && checkout.isIdle) {
      trackLaunchFunnel("sooner_offer_declined", {
        ...funnel,
        week: offeredWeek,
      })
    }
    onOpenChange(open)
  }

  const handleUpgrade = () => {
    trackLaunchFunnel("launch_paid_click", { ...funnel, week })
    if (isSameWeek(week, offeredWeek) && checkout.isIdle) {
      trackLaunchFunnel("sooner_offer_accepted", { ...funnel, week })
    }
    checkout.mutate(
      buildListingCheckout({
        tier: selectedTier,
        itemType: item.itemType,
        itemId: item.id,
        wantedWeek: week,
        // Paid-only fields from an abandoned checkout are saved by the result dialog on /submit.
        returnToSubmit: readPendingLaunch(item.id) !== null,
        rewardId: rewardPrice.rewardId,
      }),
      { onError: rewardPrice.handleCheckoutError }
    )
  }

  const handleUsePack = async () => {
    try {
      await packLaunch.mutateAsync({
        itemType: item.itemType,
        itemId: item.id,
        ...(week && { launchYear: week.year, launchWeek: week.week }),
      })
    } catch (error) {
      toast.error(
        "Couldn't use a pack launch",
        error instanceof Error ? error.message : "Please try again."
      )
      return
    }
    trackLaunchFunnel("launch_pack_used", { ...funnel, week })
    toast.success(
      `${item.name} is now on ${plan.name}`,
      week ? `It launches ${formatWeekDates(week)}.` : undefined
    )
    onOpenChange(false)
    router.refresh()
  }

  if (availableTiers.length === 0) return null

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto font-sans sm:max-w-lg">
        <DialogHeader className="pr-8 text-left">
          <DialogTitle className="text-lg font-bold text-slate-900">
            Upgrade {item.name}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-slate-600">
            Now on {PLANS[item.tier].name}. Paid plans add a permanent Do-Follow
            link, a verified badge, an AI-written launch story and promoted{" "}
            {PAID_PLACEMENT_SCOPE}.
            {!balance && " You pay the price of the plan once."}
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
          {!balance && <RewardPriceNote {...rewardPrice} />}
        </div>

        <DialogFooter className="mt-2">
          <Button
            type="button"
            size="lg"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isBusy}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="lg"
            onClick={balance ? handleUsePack : handleUpgrade}
            disabled={isBusy}
          >
            {isBusy && <Spinner className="size-3.5" />}
            {balance
              ? describePackUse(balance)
              : `Pay ${rewardPrice.price} for ${plan.name}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
