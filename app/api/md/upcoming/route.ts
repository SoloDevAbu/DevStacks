import { NextResponse } from "next/server"
import { AI_SURFACE_CACHE_CONTROL } from "@/constants/cache"
import { MAX_FREE_LAUNCHES_PER_WEEK } from "@/constants/launches"
import { ROUTES } from "@/constants/routes"
import { SITE_CONFIG } from "@/constants/site"
import { getCachedUpcomingLaunchesSnapshot } from "@/db/queries/launches/upcoming"
import { createMarkdownResponse } from "@/lib/seo/markdown-twins"
import { getListingPath, toAbsoluteUrl } from "@/utils/urls"

export const revalidate = 900

export const GET = async () => {
  try {
    const snapshot = await getCachedUpcomingLaunchesSnapshot()
    const canonicalUrl = toAbsoluteUrl(ROUTES.UPCOMING)

    const slotLines = snapshot.slotWeeks.map(
      (week) =>
        `- **Week ${week.isoWeek}, ${week.isoYear} (${week.dateRange})**: ${week.freeSlotsUsed}/${MAX_FREE_LAUNCHES_PER_WEEK} free slots booked (${week.freeSlotsRemaining} remaining) · ${week.approvedCount} approved scheduled`
    )

    const weekSections = snapshot.scheduledWeeks.map((week) => {
      const items = week.items.map((item) => {
        const url = toAbsoluteUrl(
          getListingPath({ itemKind: item.itemKind, slug: item.slug })
        )
        return `- [${item.name}](${url}) (${item.itemKind}) — ${item.tagline}`
      })
      return `## Week ${week.isoWeek}, ${week.isoYear} (${week.dateRange})\n\n${week.freeSlotsUsed}/${MAX_FREE_LAUNCHES_PER_WEEK} free slots booked · ${week.freeSlotsRemaining} free slots remaining\n\n${items.join("\n")}`
    })

    const content = `# Upcoming Launches — ${SITE_CONFIG.name}

> Canonical: ${canonicalUrl}
> View-only schedule of approved products and developer tools queued for upcoming Monday 00:00 UTC cohorts.

## Weekly Free Slot Availability

${slotLines.length > 0 ? slotLines.join("\n") : "- Upcoming weeks open automatically each Monday."}

${weekSections.length > 0 ? weekSections.join("\n\n") : "## Scheduled Launches\n\nNo approved upcoming launches scheduled yet."}
`

    return createMarkdownResponse(
      content,
      canonicalUrl,
      AI_SURFACE_CACHE_CONTROL
    )
  } catch {
    return new NextResponse("# 500 Error\n\nFailed to load upcoming launches.", {
      status: 500,
      headers: { "Content-Type": "text/markdown; charset=utf-8" },
    })
  }
}
