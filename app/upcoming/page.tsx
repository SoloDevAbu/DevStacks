import type { Metadata } from "next"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { UpcomingSlotsHero } from "@/components/launches/upcoming-slots-hero"
import { UpcomingWeekList } from "@/components/launches/upcoming-week-list"
import { ROUTES } from "@/constants/routes"
import { SITE_CONFIG } from "@/constants/site"
import { MAX_FREE_LAUNCHES_PER_WEEK } from "@/constants/launches"
import { getCachedUpcomingLaunchesSnapshot } from "@/db/queries/launches/upcoming"
import {
  breadcrumbSchema,
  buildEntityGraph,
  collectionPageSchema,
  safeJsonLd,
} from "@/lib/seo/schema"
import { buildSocialMetadata } from "@/utils/seo"
import { getListingPath, toAbsoluteUrl } from "@/utils/urls"

export const revalidate = 900

export const generateMetadata = async (): Promise<Metadata> => {
  const snapshot = await getCachedUpcomingLaunchesSnapshot()
  const nextWeekSummary = snapshot.nextWeek
    ? `Week ${snapshot.nextWeek.isoWeek} (${snapshot.nextWeek.freeSlotsUsed}/${MAX_FREE_LAUNCHES_PER_WEEK} free slots booked, ${snapshot.nextWeek.freeSlotsRemaining} remaining)`
    : "upcoming launch cohorts"

  const title = "Upcoming Launches & Weekly Slot Availability"
  const description = `See approved products and developer tools queued for upcoming ${SITE_CONFIG.name} launch weeks, including ${nextWeekSummary}.`
  const canonical = toAbsoluteUrl(ROUTES.UPCOMING)

  return {
    title,
    description,
    robots: { index: true, follow: true },
    alternates: {
      canonical,
      types: {
        "text/markdown": toAbsoluteUrl(ROUTES.UPCOMING_MARKDOWN),
      },
    },
    ...buildSocialMetadata({ title, description, url: canonical }),
  }
}

const UpcomingPage = async () => {
  const snapshot = await getCachedUpcomingLaunchesSnapshot()
  const pageUrl = toAbsoluteUrl(ROUTES.UPCOMING)
  const allUpcomingItems = snapshot.scheduledWeeks.flatMap((week) => week.items)

  const jsonLd = buildEntityGraph([
    breadcrumbSchema([
      { name: "Home", url: SITE_CONFIG.url },
      { name: "Upcoming Launches", url: pageUrl },
    ]),
    collectionPageSchema({
      name: `Upcoming Product & Tool Launches — ${SITE_CONFIG.name}`,
      description: `Approved products and developer tools scheduled for upcoming ${SITE_CONFIG.name} launch weeks.`,
      url: pageUrl,
      dateModified: new Date(snapshot.lastUpdated),
      items: allUpcomingItems.map((item) => ({
        name: item.name,
        url: toAbsoluteUrl(
          getListingPath({ itemKind: item.itemKind, slug: item.slug })
        ),
        description: item.tagline,
      })),
    }),
  ])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <div className="relative flex min-h-full flex-col bg-white">
        <PageBreadcrumb
          items={[
            { name: "Home", href: ROUTES.HOME },
            { name: "Upcoming Launches" },
          ]}
        />
        <UpcomingSlotsHero
          nextWeek={snapshot.nextWeek}
          slotWeeks={snapshot.slotWeeks}
          scheduledWeeks={snapshot.scheduledWeeks}
          totalApprovedUpcoming={snapshot.totalApprovedUpcoming}
        />
        <UpcomingWeekList weeks={snapshot.scheduledWeeks} />
      </div>
    </>
  )
}

export default UpcomingPage
