import { SidebarFeedbackButton } from "@/components/layout/sidebar-feedback-button"
import { SidebarAdCard } from "@/components/ads/sidebar-ad-card"
import { SidebarFeaturedLaunches } from "@/components/layout/sidebar-featured-launches"
import { SidebarWeeklyWinners } from "@/components/layout/sidebar-weekly-winners"

export const RightSidebar = () => {
  return (
    <div className="flex h-full flex-col gap-5 p-6 xl:p-7">
      {/* Feedback Trigger Button */}
      <SidebarFeedbackButton />

      {/* 1. Dynamic Sponsored Ads and Promotion Card */}
      <SidebarAdCard />

      {/* 2. Premium & Premium+ Weekly Launches */}
      <SidebarFeaturedLaunches />

      {/* 3. Past Week's Top 3 Winners */}
      <SidebarWeeklyWinners />
    </div>
  )
}
