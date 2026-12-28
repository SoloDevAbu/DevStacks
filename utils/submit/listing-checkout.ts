import type { PaidTier } from "@/constants/plans"
import type { SubmitWeek } from "@/constants/routes"
import type { LaunchItemType } from "@/constants/launches"
import type { CheckoutListingInput } from "@/lib/validation/payment"
import { isFutureWeek } from "@/utils/iso-weeks"

// The listing may have been saved in a later week because the wanted one was full, so checkout
// always names the week the buyer wanted. A week that has since started can't be booked any more;
// it is left out so the buyer can still pay and keep the saved week.
export const buildListingCheckout = ({
  tier,
  itemType,
  itemId,
  wantedWeek,
  returnToSubmit = true,
  rewardId,
}: {
  tier: PaidTier
  itemType: LaunchItemType
  itemId: string
  wantedWeek?: SubmitWeek | null
  returnToSubmit?: boolean
  rewardId?: string
}): CheckoutListingInput => ({
  paymentType: "listing",
  tier,
  itemType,
  itemId,
  returnToSubmit,
  ...(rewardId && { rewardId }),
  ...(wantedWeek &&
    isFutureWeek(wantedWeek.year, wantedWeek.week) && {
      launchYear: wantedWeek.year,
      launchWeek: wantedWeek.week,
    }),
})
