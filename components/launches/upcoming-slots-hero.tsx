import Link from "next/link"
import { Button } from "@/components/ui/button"
import { FramedGrid } from "@/components/shared/framed-grid"
import { MAX_FREE_LAUNCHES_PER_WEEK } from "@/constants/launches"
import { ROUTES } from "@/constants/routes"
import type { UpcomingLaunchWeek } from "@/db/queries/launches/upcoming"
import {
  dashedGrid2,
  dashedGridCell,
  monoLabel,
  mutedText,
  upcomingHeroDescription,
  upcomingHeroHeaderRow,
  upcomingHeroSection,
  upcomingHeroTitle,
  upcomingSlotHeadline,
  upcomingSlotRemainingText,
  upcomingSlotRow,
  upcomingWeekAnchorChip,
  upcomingWeekNavStrip,
} from "@/utils/styles"

interface UpcomingSlotsHeroProps {
  nextWeek: UpcomingLaunchWeek | null
  slotWeeks: UpcomingLaunchWeek[]
  scheduledWeeks: UpcomingLaunchWeek[]
  totalApprovedUpcoming: number
}

const formatSlotSummary = (week: UpcomingLaunchWeek) =>
  `${week.freeSlotsUsed}/${MAX_FREE_LAUNCHES_PER_WEEK} free booked · ${week.freeSlotsRemaining} free left`

const weekAnchorId = (year: number, week: number) => `week-${year}-W${week}`

export const UpcomingSlotsHero = ({
  nextWeek,
  slotWeeks,
  scheduledWeeks,
  totalApprovedUpcoming,
}: UpcomingSlotsHeroProps) => {
  const followingWeeks = slotWeeks.slice(1, 5)
  const jumpWeeks = scheduledWeeks

  return (
    <>
      <section className={upcomingHeroSection}>
        <div className={upcomingHeroHeaderRow}>
          <div>
            <p className={monoLabel}>UPCOMING LAUNCH QUEUE · VIEW-ONLY</p>
            <h1 className={upcomingHeroTitle}>
              Upcoming Product &amp; Tool Launches
            </h1>
            <p className={upcomingHeroDescription}>
              Approved launches queued for upcoming Monday 00:00 UTC cohorts.
              {totalApprovedUpcoming > 0
                ? ` ${totalApprovedUpcoming} approved ${totalApprovedUpcoming === 1 ? "launch" : "launches"} scheduled ahead.`
                : " Browse open weekly slots below."}
            </p>
          </div>
          <Button
            variant="default"
            size="sm"
            nativeButton={false}
            render={<Link href={ROUTES.SUBMIT} />}
          >
            Reserve a launch slot →
          </Button>
        </div>

        {nextWeek && (
          <div className="mt-6">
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
                  {nextWeek.freeSlotsRemaining === 1 ? "slot" : "slots"}{" "}
                  remaining · {nextWeek.approvedCount} approved{" "}
                  {nextWeek.approvedCount === 1 ? "launch" : "launches"}{" "}
                  scheduled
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
          </div>
        )}
      </section>

      {jumpWeeks.length > 0 && (
        <nav aria-label="Upcoming launch weeks" className={upcomingWeekNavStrip}>
          <span className={monoLabel}>Jump to week:</span>
          {jumpWeeks.map((week) => (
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
