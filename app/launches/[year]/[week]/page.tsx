import Link from "next/link"
import type { Metadata } from "next"
import { buildSocialMetadata, formatLaunchWeekTitle } from "@/utils/seo"
import { notFound } from "next/navigation"
import { cache } from "react"
import { PageHeader } from "@/components/shared/page-header"
import { LaunchWeekList } from "@/components/shared/launch-week-list"
import { LaunchWeekNav } from "@/components/launches/launch-week-nav"
import type { FeedItem } from "@/components/shared/feed-card"
import { SITE_CONFIG } from "@/constants/site"
import { LAUNCH_DATA_TOTAL_LAUNCHES } from "@/constants/guides/launch-data"
import { GUIDE_SLUGS } from "@/constants/guides/slugs"
import { LAUNCH_WEEKS_PRERENDERED } from "@/constants/launches"
import { ROUTES } from "@/constants/routes"
import { inlineTextLink } from "@/utils/styles"
import { getLaunchWeekSnapshot } from "@/lib/launches/launch-week"
import { getCachedLaunchWeekSummaries } from "@/lib/launches/launch-archive"
import { parseLaunchWeekParams } from "@/lib/launches/launch-week-params"
import { formatLaunchWeekHeading } from "@/lib/seo/markdown-twins"
import {
  breadcrumbSchema,
  collectionPageSchema,
  buildEntityGraph,
  safeJsonLd,
} from "@/lib/seo/schema"
import { AI_PROMPTS } from "@/lib/prompts"
import { isCompletedWeek } from "@/utils/iso-weeks"
import { formatWeekRankingNote } from "@/utils/launches/ranking-note"
import { getListingPath, toAbsoluteUrl } from "@/utils/urls"

export const revalidate = 86400

// Recent weeks are pre-rendered; older ones render on first visit and are then cached.
export const generateStaticParams = async () => {
  const summaries = await getCachedLaunchWeekSummaries().catch(() => [])
  return summaries
    .slice(0, LAUNCH_WEEKS_PRERENDERED)
    .map(({ year, week }) => ({ year: String(year), week: `week-${week}` }))
}

interface LaunchWeekPageProps {
  params: Promise<{ year: string; week: string }>
}

const loadLaunchWeek = cache(async (rawYear: string, rawWeek: string) => {
  const params = parseLaunchWeekParams(rawYear, rawWeek)
  if (!params) return null
  const snapshot = await getLaunchWeekSnapshot(params.year, params.week)
  return snapshot
})

export const generateMetadata = async ({
  params,
}: LaunchWeekPageProps): Promise<Metadata> => {
  const { year, week } = await params
  const snapshot = await loadLaunchWeek(year, week)
  if (!snapshot) return { robots: { index: false, follow: true } }

  const canonical = toAbsoluteUrl(
    ROUTES.LAUNCH_WEEK(snapshot.year, snapshot.week)
  )
  const title = formatLaunchWeekTitle(snapshot.weekLabel, snapshot.year)
  const description = `${snapshot.items.length} products and developer tools launched on ${SITE_CONFIG.name} in ${snapshot.weekLabel} of ${snapshot.year} (${snapshot.dateRange})${formatWeekRankingNote(snapshot.year, snapshot.week)}`

  return {
    title,
    description,
    robots:
      snapshot.items.length === 0 ? { index: false, follow: true } : undefined,
    alternates: {
      canonical,
      types: {
        "text/markdown": toAbsoluteUrl(
          ROUTES.LAUNCH_WEEK_MARKDOWN(snapshot.year, snapshot.week)
        ),
      },
    },
    ...buildSocialMetadata({ title, description, url: canonical }),
  }
}

const LaunchWeekPage = async ({ params }: LaunchWeekPageProps) => {
  const { year, week } = await params
  const [snapshot, summaries] = await Promise.all([
    loadLaunchWeek(year, week),
    getCachedLaunchWeekSummaries(),
  ])
  if (!snapshot) notFound()

  const earliest =
    summaries.length > 0
      ? summaries[summaries.length - 1]
      : { year: snapshot.year, week: snapshot.week }

  if (
    snapshot.year < earliest.year ||
    (snapshot.year === earliest.year && snapshot.week < earliest.week)
  ) {
    notFound()
  }

  const pageUrl = toAbsoluteUrl(
    ROUTES.LAUNCH_WEEK(snapshot.year, snapshot.week)
  )
  const heading = formatLaunchWeekHeading(snapshot)
  const items = snapshot.items as FeedItem[]
  const isFinishedWeek = isCompletedWeek(snapshot.year, snapshot.week)
  const showWinnerBadgeCta = items.length > 0 && isFinishedWeek
  const topThree = items.slice(0, 3)
  const hasTopProducts = topThree.some((item) => item.itemKind === "product")
  const hasTopTools = topThree.some((item) => item.itemKind === "tool")

  const jsonLd = buildEntityGraph([
    breadcrumbSchema([
      { name: "Home", url: SITE_CONFIG.url },
      { name: heading, url: pageUrl },
    ]),
    collectionPageSchema({
      name: `Product & developer tool launches — ${heading}`,
      description: `Products and developer tools launched on ${SITE_CONFIG.name} in ${heading}, ranked by community votes.`,
      url: pageUrl,
      dateModified: snapshot.lastUpdated,
      items: items.map((item) => ({
        name: item.name,
        url: toAbsoluteUrl(getListingPath(item)),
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
      <div className="relative flex min-h-full flex-col bg-slate-50/50">
        <PageHeader
          heading={`Product & Dev Tool Launches — ${heading}`}
          description={`${items.length} products and developer tools launched on ${SITE_CONFIG.name} between ${snapshot.dateRange}, ${snapshot.year}${formatWeekRankingNote(snapshot.year, snapshot.week)}`}
          aiPrompt={AI_PROMPTS.weeklyLaunches}
          variant="discover-weekly-launches"
        />
        <LaunchWeekNav
          currentYear={snapshot.year}
          currentWeek={snapshot.week}
          earliestYear={earliest.year}
          earliestWeek={earliest.week}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-border bg-white px-6 py-2.5 text-xs text-slate-600 md:px-8">
          <span>
            Comparing launch weeks, categories, and pricing across Fall 2026?
          </span>
          <div className="flex flex-wrap items-center gap-4">
            {showWinnerBadgeCta &&
              (hasTopProducts && hasTopTools ? (
                <span>
                  Top-3 winners: embed ranked badge (
                  <Link
                    href={ROUTES.DASHBOARD_PRODUCTS}
                    className={inlineTextLink}
                  >
                    products
                  </Link>{" "}
                  ·{" "}
                  <Link
                    href={ROUTES.DASHBOARD_TOOLS}
                    className={inlineTextLink}
                  >
                    tools
                  </Link>
                  )
                </span>
              ) : (
                <Link
                  href={
                    hasTopTools
                      ? ROUTES.DASHBOARD_TOOLS
                      : ROUTES.DASHBOARD_PRODUCTS
                  }
                  className={inlineTextLink}
                >
                  Top-3 winners: embed ranked badge →
                </Link>
              ))}
            <Link
              href={ROUTES.GUIDE(GUIDE_SLUGS.LAUNCH_DATA)}
              className={inlineTextLink}
            >
              See what {LAUNCH_DATA_TOTAL_LAUNCHES} launches tell us →
            </Link>
          </div>
        </div>
        <LaunchWeekList items={items} promotedFirst={!isFinishedWeek} />
      </div>
    </>
  )
}

export default LaunchWeekPage
