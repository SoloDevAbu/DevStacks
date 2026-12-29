import Link from "next/link"
import { FramedGrid } from "@/components/shared/framed-grid"
import { MAX_FREE_LAUNCHES_PER_WEEK } from "@/constants/launches"
import type { UpcomingLaunchWeek } from "@/db/queries/launches/upcoming"
import {
  dashedGrid2,
  dashedGridCell,
  monoLabel,
  mutedText,
  pageSectionBody,
  upcomingSlotHeadline,
  upcomingSlotRemainingText,
  upcomingSlotRow,
  upcomingWeekAnchorChip,
  upcomingWeekNavStrip,
} from "@/utils/styles"

interface UpcomingSlotsSectionProps {
  nextWeek: UpcomingLaunchWeek | null
  slotWeeks: UpcomingLaunchWeek[]
  scheduledWeeks: UpcomingLaunchWeek[]
}

const formatSlotSummary = (week: UpcomingLaunchWeek) =>
  `${week.freeSlotsUsed}/${MAX_FREE_LAUNCHES_PER_WEEK} free booked · ${week.freeSlotsRemaining} free left`

const weekAnchorId = (year: number, week: number) => `week-${year}-W${week}`

export const UpcomingSlotsSection = ({
  nextWeek,
  slotWeeks,
  scheduledWeeks,
}: UpcomingSlotsSectionProps) => {
  const followingWeeks = slotWeeks.slice(1, 5)

  return (
    <>
      {nextWeek && (
        <section className={pageSectionBody}>
          <FramedGrid className={dashedGrid2}>
            <div className={dashedGridCell}>
              <span className={monoLabel}>
                NEXT WEEK · WEEK {nextWeek.isoWeek}, {nextWeek.isoYear} (
                {nextWeek.dateRange})
              </span>
              <p className={upcomingSlotHeadline}>
                {nextWeek.freeSlotsUsed} / {MAX_FREE_LAUNCHES_PER_WEEK} free
                slots booked
              </p>
              <p className={upcomingSlotRemainingText}>
                {nextWeek.freeSlotsRemaining} free{" "}
                {nextWeek.freeSlotsRemaining === 1 ? "slot" : "slots"} remaining
                · {nextWeek.approvedCount} approved{" "}
                {nextWeek.approvedCount === 1 ? "launch" : "launches"} scheduled
              </p>
            </div>

            <div className={dashedGridCell}>
              <span className={monoLabel}>UPCOMING WEEKS AVAILABILITY</span>
              <div className="flex flex-col">
                {followingWeeks.map((week) => (
                  <div
                    key={`${week.isoYear}-${week.isoWeek}`}
                    className={upcomingSlotRow}
                  >
                    <span className="font-semibold text-slate-800">
                      Week {week.isoWeek} ({week.dateRange})
                    </span>
                    <span className="font-mono text-slate-600">
                      {formatSlotSummary(week)}
                    </span>
                  </div>
                ))}
                {followingWeeks.length === 0 && (
                  <p className={mutedText}>
                    Additional upcoming weeks open automatically each Monday.
                  </p>
                )}
              </div>
            </div>
          </FramedGrid>
        </section>
      )}

      {scheduledWeeks.length > 0 && (
        <nav
          aria-label="Upcoming launch weeks"
          className={upcomingWeekNavStrip}
        >
          <span className={monoLabel}>Jump to week:</span>
          {scheduledWeeks.map((week) => (
            <Link
              key={`${week.isoYear}-${week.isoWeek}`}
              href={`#${weekAnchorId(week.isoYear, week.isoWeek)}`}
              className={upcomingWeekAnchorChip}
            >
              <span>W{week.isoWeek}</span>
              <span className="text-slate-400">
                {week.freeSlotsUsed}/{MAX_FREE_LAUNCHES_PER_WEEK}
              </span>
            </Link>
          ))}
        </nav>
      )}
    </>
  )
}
