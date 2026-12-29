import type { Metadata } from "next"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { CtaLinks } from "@/components/shared/cta-links"
import { PageHeader } from "@/components/shared/page-header"
import { UpcomingSlotsSection } from "@/components/launches/upcoming-slots-section"
import { AI_PROMPTS } from "@/lib/prompts"
import {
  UpcomingWeekList,
  type UpcomingWeekRow,
  type UpcomingWeekSection,
} from "@/components/launches/upcoming-week-list"
import { ROUTES } from "@/constants/routes"
import { SITE_CONFIG } from "@/constants/site"
import { MAX_FREE_LAUNCHES_PER_WEEK } from "@/constants/launches"
import { PLANS } from "@/constants/plans"
import {
  getCachedUpcomingLaunchesSnapshot,
  type UpcomingLaunchItem,
  type UpcomingLaunchWeek,
} from "@/db/queries/launches/upcoming"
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

const toRow = (item: UpcomingLaunchItem): UpcomingWeekRow => ({
  href: getListingPath({ itemKind: item.itemKind, slug: item.slug }),
  name: item.name,
  tagline: item.tagline,
  logoUrl: item.logoUrl,
  websiteUrl: item.websiteUrl,
  itemKind: item.itemKind,
  category: item.category,
  planName: PLANS[item.tier]?.name ?? item.tier,
  maker: item.makerUsername ? `@${item.makerUsername}` : item.makerName,
  makerHref: item.makerUsername ? ROUTES.MAKER(item.makerUsername) : null,
})

const toSection = (week: UpcomingLaunchWeek): UpcomingWeekSection => ({
  id: `${week.isoYear}-W${week.isoWeek}`,
  title: `Week ${week.isoWeek}, ${week.isoYear} · ${week.dateRange}`,
  slotSummary: `${week.approvedCount} APPROVED · ${week.freeSlotsUsed}/${MAX_FREE_LAUNCHES_PER_WEEK} FREE BOOKED · ${week.freeSlotsRemaining} FREE LEFT`,
  rows: week.items.map(toRow),
})

const UpcomingPage = async () => {
  const snapshot = await getCachedUpcomingLaunchesSnapshot()
  const pageUrl = toAbsoluteUrl(ROUTES.UPCOMING)
  const allUpcomingItems = snapshot.scheduledWeeks.flatMap((week) => week.items)

  const { totalApprovedUpcoming } = snapshot
  const upcomingSummary =
    totalApprovedUpcoming > 0
      ? `${totalApprovedUpcoming} approved ${totalApprovedUpcoming === 1 ? "launch" : "launches"} scheduled ahead.`
      : "Browse open weekly slots below."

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
        <PageHeader
          variant="discover-weekly-launches"
          heading="Upcoming Product & Tool Launches"
          description={`Approved launches queued for upcoming Monday 00:00 UTC cohorts. ${upcomingSummary}`}
          aiPrompt={AI_PROMPTS.upcoming}
          askAiLabel="ASK AI ABOUT UPCOMING LAUNCHES"
          metrics={
            <CtaLinks
              primary={{
                label: "Reserve a launch slot",
                href: ROUTES.SUBMIT,
              }}
            />
          }
        />
        <UpcomingSlotsSection
          nextWeek={snapshot.nextWeek}
          slotWeeks={snapshot.slotWeeks}
          scheduledWeeks={snapshot.scheduledWeeks}
        />
        <UpcomingWeekList weeks={snapshot.scheduledWeeks.map(toSection)} />
      </div>
    </>
  )
}

export default UpcomingPage
