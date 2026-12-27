"use client"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useLaunchAvailability } from "@/hooks/launches/use-launch-availability"
import { trackLaunchFunnel } from "@/lib/analytics/events"
import type { LaunchWeekSlot } from "@/lib/api/launches"
import { PLANS, TIER, isPaidTier, type Tier } from "@/constants/plans"
import {
  MAX_FREE_LAUNCHES_PER_WEEK,
  REVIEW_LEAD_HOURS,
  type LaunchFunnelPlace,
  type LaunchItemType,
} from "@/constants/launches"
import {
  formatWeekParam,
  parseWeekParam,
  type SubmitWeek,
} from "@/constants/routes"
import {
  formatWeekDates,
  isFreeWeekFull,
  startsBeforeReview,
} from "@/utils/launches/week-choice"
import {
  launchChoiceNote,
  weekPickerError,
  weekPickerFullNote,
  weekPickerNote,
  weekPickerOption,
  weekPickerTrigger,
} from "@/utils/styles"

interface LaunchWeekPickerProps {
  id: string
  selected: SubmitWeek | null
  onSelectWeek: (week: SubmitWeek, isFreeFull: boolean) => void
  itemType: LaunchItemType
  place: LaunchFunnelPlace
  // The plan a full week is offered with. On Free, that is Premium.
  tier?: Tier
  hasCredit?: boolean
  isReviewed?: boolean
}

export const LaunchWeekPicker = ({
  id,
  selected,
  onSelectWeek,
  itemType,
  place,
  tier = TIER.FREE,
  hasCredit = false,
  isReviewed = false,
}: LaunchWeekPickerProps) => {
  const { data, isLoading, isError, refetch } = useLaunchAvailability()
  const { name, price } = PLANS[isPaidTier(tier) ? tier : TIER.PREMIUM]
  const fullWeekLabel = `Free spots full · ${hasCredit ? "covered by your credit" : `${name} ${price}`}`

  const handleValueChange = (value: string | null) => {
    const week = parseWeekParam(value)
    if (!week) return
    const isFreeFull = isFreeWeekFull(data?.weeks, week)
    if (isFreeFull) {
      trackLaunchFunnel("full_week_click", { itemType, tier, week, place })
    }
    onSelectWeek(week, isFreeFull)
  }

  if (isLoading) {
    return <Skeleton className="h-10 w-full" />
  }

  if (isError || !data?.weeks?.length) {
    return (
      <div className={weekPickerError}>
        <span>Could not load available launch weeks.</span>
        <Button type="button" variant="outline" onClick={() => void refetch()}>
          Retry
        </Button>
      </div>
    )
  }

  const describeSpots = ({ isFreeFull, freeSlotsRemaining }: LaunchWeekSlot) =>
    isFreeFull
      ? fullWeekLabel
      : `${freeSlotsRemaining} of ${MAX_FREE_LAUNCHES_PER_WEEK} free spots left`

  const mayStartLate =
    !isReviewed && selected !== null && startsBeforeReview(selected)

  return (
    <>
      <Select
        value={selected ? formatWeekParam(selected) : null}
        onValueChange={handleValueChange}
      >
        <SelectTrigger id={id} className={weekPickerTrigger}>
          <SelectValue placeholder="Select a launch week">
            {(value: string | null) => {
              const week = parseWeekParam(value)
              return week ? formatWeekDates(week) : "Select a launch week"
            }}
          </SelectValue>
        </SelectTrigger>
        <SelectContent className="max-h-80 w-(--anchor-width) font-sans">
          {data.weeks.map((slot) => (
            <SelectItem
              key={slot.startDate}
              value={formatWeekParam({
                year: slot.isoYear,
                week: slot.isoWeek,
              })}
              className="cursor-pointer px-3 py-2.5"
            >
              <span className={weekPickerOption}>
                <span className="font-bold text-slate-900">
                  {slot.dateRange}
                </span>
                <span
                  className={
                    slot.isFreeFull ? weekPickerFullNote : weekPickerNote
                  }
                >
                  {describeSpots(slot)}
                </span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p role="status" className={mayStartLate ? launchChoiceNote : "sr-only"}>
        {mayStartLate &&
          `This week starts in less than ${REVIEW_LEAD_HOURS} hours. If our review takes longer, your launch goes live as soon as it's approved.`}
      </p>
    </>
  )
}
