import Link from "next/link"
import { ROUTES } from "@/constants/routes"
import { formatLaunchStart } from "@/utils/iso-weeks"
import { inlineTextLink, monoLabel, upcomingScheduledBanner } from "@/utils/styles"

interface ScheduledLaunchBannerProps {
  launchYear: number
  launchWeek: number
}

export const ScheduledLaunchBanner = ({
  launchYear,
  launchWeek,
}: ScheduledLaunchBannerProps) => (
  <div className={upcomingScheduledBanner}>
    <p>
      <span className={monoLabel}>SCHEDULED LAUNCH</span> · Week {launchWeek},{" "}
      {launchYear} — Goes live {formatLaunchStart(launchYear, launchWeek)}.
      View-only preview until launch day.
    </p>
    <Link
      href={`${ROUTES.UPCOMING}#week-${launchYear}-W${launchWeek}`}
      className={inlineTextLink}
    >
      All upcoming launches →
    </Link>
  </div>
)
