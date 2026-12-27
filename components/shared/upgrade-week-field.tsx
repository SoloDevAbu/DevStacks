import { Label } from "@/components/ui/label"
import { LaunchWeekPicker } from "@/components/shared/launch-week-picker"
import { RefundNote } from "@/components/shared/refund-note"
import { SUBMISSION_STATUS } from "@/constants/moderation"
import type { PaidTier } from "@/constants/plans"
import type { LaunchFunnelPlace, LaunchItemType } from "@/constants/launches"
import type { SubmitWeek } from "@/constants/routes"
import {
  formatWeekDates,
  getSavedWeek,
  hasWeekStarted,
  isBookableWeek,
  isBookingClosed,
  isSameWeek,
  type ListingSchedule,
} from "@/utils/launches/week-choice"
import { launchChoiceNote } from "@/utils/styles"

interface UpgradeWeekFieldProps {
  id: string
  listing: ListingSchedule
  // From useUpgradeWeek; null means the listing is live and keeps its week.
  week: SubmitWeek | null
  onSelectWeek: (week: SubmitWeek) => void
  tier: PaidTier
  itemType: LaunchItemType
  place: LaunchFunnelPlace
}

const describeWeek = (
  saved: SubmitWeek | null,
  week: SubmitWeek | null
): string => {
  if (!week) {
    const dates = saved ? ` (${formatWeekDates(saved)})` : ""
    return `This listing is already live, so it keeps its launch week${dates}. The upgrade changes its plan only.`
  }
  const dates = formatWeekDates(week)
  if (!saved) return `After payment, it launches ${dates}.`
  if (isSameWeek(saved, week)) {
    return `Booked for ${dates}. You can move it to any week listed, full or not.`
  }
  if (hasWeekStarted(saved)) {
    return `${formatWeekDates(saved)} has already started. After payment, it launches ${dates}.`
  }
  const reach =
    isBookableWeek(saved) || isBookingClosed(saved)
      ? ""
      : " Its current week is further ahead than paid launches can be booked."
  return `Booked for ${formatWeekDates(saved)} now. Payment moves it to ${dates}.${reach}`
}

export const UpgradeWeekField = ({
  id,
  listing,
  week,
  onSelectWeek,
  tier,
  itemType,
  place,
}: UpgradeWeekFieldProps) => (
  <div className="flex flex-col gap-1.5">
    {week && (
      <>
        <Label htmlFor={id} className="text-xs font-semibold text-slate-700">
          Launch week
        </Label>
        <LaunchWeekPicker
          id={id}
          selected={week}
          onSelectWeek={onSelectWeek}
          tier={tier}
          itemType={itemType}
          place={place}
          isReviewed={listing.status === SUBMISSION_STATUS.APPROVED}
        />
      </>
    )}
    <p role="status" className={launchChoiceNote}>
      {describeWeek(
        listing.awaitingPayment ? null : getSavedWeek(listing),
        week
      )}
    </p>
    <RefundNote isLive={!week} />
  </div>
)
