"use client"

import {
  SidebarLaunchRow,
  SidebarLaunchSkeleton,
} from "@/components/layout/sidebar-launch-row"
import { RIGHT_SIDEBAR_MEDIA_QUERY } from "@/constants/breakpoints"
import { useWeeklyPremiumLaunches } from "@/hooks/launches/use-weekly-premium-launches"
import { useMediaQuery } from "@/hooks/shared/use-media-query"
import { sidebarHeading } from "@/utils/styles"

export const SidebarFeaturedLaunches = () => {
  const isSidebarVisible = useMediaQuery(RIGHT_SIDEBAR_MEDIA_QUERY)
  const { data: launches = [], isPending } = useWeeklyPremiumLaunches({
    enabled: isSidebarVisible,
  })

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between px-1">
        <p className={sidebarHeading}>Featured This Week</p>
        <span className="font-mono text-[10px] font-medium text-slate-400">
          PRO
        </span>
      </div>

      {isPending ? (
        <SidebarLaunchSkeleton />
      ) : launches.length === 0 ? (
        <div className="border border-dashed border-slate-200/80 p-3.5 text-center">
          <p className="text-xs font-medium text-slate-400">
            No featured launches this week yet.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-0.5">
          {launches.map((item) => (
            <SidebarLaunchRow key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}
