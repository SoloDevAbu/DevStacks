"use client"

import {
  SidebarLaunchRow,
  SidebarLaunchSkeleton,
} from "@/components/layout/sidebar-launch-row"
import { IntentLink } from "@/components/shared/intent-link"
import { RIGHT_SIDEBAR_MEDIA_QUERY } from "@/constants/breakpoints"
import { ROUTES } from "@/constants/routes"
import { usePreviousWeekWinners } from "@/hooks/launches/use-previous-week-winners"
import { useMediaQuery } from "@/hooks/shared/use-media-query"
import { sidebarHeading } from "@/utils/styles"

export const SidebarWeeklyWinners = () => {
  const isSidebarVisible = useMediaQuery(RIGHT_SIDEBAR_MEDIA_QUERY)
  const { data, isPending } = usePreviousWeekWinners(isSidebarVisible)
  const winners = data?.winners ?? []

  return (
    <div className="flex flex-col gap-2.5 border-t border-dashed border-border pt-5">
      <div className="flex items-center justify-between px-1">
        <p className={sidebarHeading}>Past Week&apos;s Winners</p>
        {data ? (
          <IntentLink
            href={ROUTES.LAUNCH_WEEK(data.year, data.week)}
            className="font-mono text-[10px] font-medium text-indigo-600 hover:underline"
          >
            {data.weekLabel} →
          </IntentLink>
        ) : (
          <span className="font-mono text-[10px] font-medium text-slate-400">
            TOP 3
          </span>
        )}
      </div>

      {isPending ? (
        <SidebarLaunchSkeleton />
      ) : winners.length === 0 ? (
        <div className="border border-dashed border-slate-200/80 p-3.5 text-center">
          <p className="text-xs font-medium text-slate-400">
            No winners recorded for last week.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-0.5">
          {winners.map((item, index) => (
            <SidebarLaunchRow key={item.id} item={item} rank={index + 1} />
          ))}
        </div>
      )}
    </div>
  )
}
