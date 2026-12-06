import Link from "next/link"
import { CalendarDays } from "lucide-react"
import { ROUTES } from "@/constants/routes"
import { hasLaunched } from "@/lib/catalog/visibility"
import { cn } from "@/lib/utils"
import { formatWeekTitle, getListingLaunchWeek } from "@/utils/iso-weeks"
import {
  specBadge,
  specRow,
  specRowHeader,
  specRowTitle,
  specRowValue,
} from "@/utils/styles"

interface LaunchWeekSpecRowProps {
  launchYear?: number | null
  launchWeek?: number | null
  createdAt?: Date | string | null
}

export const LaunchWeekSpecRow = (props: LaunchWeekSpecRowProps) => {
  const launch = getListingLaunchWeek(props)
  if (!launch) return null
  const isLive = hasLaunched({
    launchYear: launch.year,
    launchWeek: launch.week,
  })
  const href = isLive
    ? ROUTES.LAUNCH_WEEK(launch.year, launch.week)
    : `${ROUTES.UPCOMING}#week-${launch.year}-W${launch.week}`

  return (
    <div className={specRow}>
      <div className={specRowHeader}>
        <span className={specBadge}>
          <CalendarDays className="size-3 text-slate-600" />
        </span>
        <h3 className={specRowTitle}>Launch Week</h3>
      </div>
      <Link
        href={href}
        className={cn(specRowValue, "hover:text-blue-600 hover:underline")}
      >
        {isLive ? "Launched in" : "Scheduled for"}{" "}
        {formatWeekTitle(launch.year, launch.week)}
      </Link>
    </div>
  )
}
