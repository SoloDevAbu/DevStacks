import { getCachedUpcomingLaunchesSnapshot } from "@/db/queries/launches/upcoming"
import { resolveUpcomingProduct } from "@/lib/products/resolve-product"
import { resolveUpcomingTool } from "@/lib/tools/resolve-tool"
import { getISOWeekRange, isFutureWeek } from "@/utils/iso-weeks"
import { getListingPath, toAbsoluteUrl } from "@/utils/urls"

export const getPublicUpcomingSchedule = async ({
  year,
  week,
}: {
  year?: number
  week?: number
} = {}) => {
  const snapshot = await getCachedUpcomingLaunchesSnapshot()

  if (year !== undefined && week !== undefined) {
    if (!isFutureWeek(year, week)) {
      return null
    }
    const slotWeeks = snapshot.slotWeeks.filter(
      (w) => w.isoYear === year && w.isoWeek === week
    )
    const scheduledWeeks = snapshot.scheduledWeeks
      .filter((w) => w.isoYear === year && w.isoWeek === week)
      .map(formatScheduledWeek)

    return {
      nextWeek: snapshot.nextWeek ? formatSlotSummary(snapshot.nextWeek) : null,
      slotWeeks: slotWeeks.map(formatSlotSummary),
      scheduledWeeks,
      totalApprovedUpcoming: scheduledWeeks.reduce(
        (sum, w) => sum + w.approvedCount,
        0
      ),
      lastUpdated: snapshot.lastUpdated,
    }
  }

  return {
    nextWeek: snapshot.nextWeek ? formatSlotSummary(snapshot.nextWeek) : null,
    slotWeeks: snapshot.slotWeeks.map(formatSlotSummary),
    scheduledWeeks: snapshot.scheduledWeeks.map(formatScheduledWeek),
    totalApprovedUpcoming: snapshot.totalApprovedUpcoming,
    lastUpdated: snapshot.lastUpdated,
  }
}

const formatSlotSummary = (
  week: Awaited<ReturnType<typeof getCachedUpcomingLaunchesSnapshot>>["slotWeeks"][number]
) => ({
  isoYear: week.isoYear,
  isoWeek: week.isoWeek,
  weekLabel: week.weekLabel,
  dateRange: week.dateRange,
  startDate: week.startDate,
  endDate: week.endDate,
  freeSlotsUsed: week.freeSlotsUsed,
  freeSlotsRemaining: week.freeSlotsRemaining,
  isFreeFull: week.isFreeFull,
  approvedCount: week.approvedCount,
})

const formatScheduledWeek = (
  week: Awaited<
    ReturnType<typeof getCachedUpcomingLaunchesSnapshot>
  >["scheduledWeeks"][number]
) => ({
  ...formatSlotSummary(week),
  items: week.items.map((item) => ({
    id: item.id,
    itemKind: item.itemKind,
    slug: item.slug,
    name: item.name,
    tagline: item.tagline,
    logoUrl: item.logoUrl,
    websiteUrl: item.websiteUrl,
    pricing: item.pricing,
    tier: item.tier,
    category: item.category,
    categorySlug: item.categorySlug,
    makerName: item.makerName,
    makerUsername: item.makerUsername,
    launchYear: item.launchYear,
    launchWeek: item.launchWeek,
    releaseDate: getISOWeekRange(
      item.launchYear,
      item.launchWeek
    ).startDate.toISOString(),
    url: toAbsoluteUrl(
      getListingPath({ itemKind: item.itemKind, slug: item.slug })
    ),
    viewOnly: true as const,
  })),
})

const omitEngagementFields = <T extends object, K extends keyof T>(
  item: T,
  keysToOmit: readonly K[]
): Omit<T, K> => {
  const clone = { ...item }
  for (const key of keysToOmit) {
    delete clone[key]
  }
  return clone as Omit<T, K>
}

export const getPublicUpcomingItemBySlug = async (slug: string) => {
  const product = await resolveUpcomingProduct(slug)
  if (product) {
    return {
      itemKind: "product" as const,
      viewOnly: true as const,
      url: toAbsoluteUrl(
        getListingPath({ itemKind: "product", slug: product.slug })
      ),
      releaseDate:
        product.launchYear && product.launchWeek
          ? getISOWeekRange(
              product.launchYear,
              product.launchWeek
            ).startDate.toISOString()
          : null,
      ...omitEngagementFields(product, [
        "likesCount",
        "viewsCount",
        "commentsCount",
        "submitterState",
      ]),
    }
  }

  const tool = await resolveUpcomingTool(slug)
  if (tool) {
    return {
      itemKind: "tool" as const,
      viewOnly: true as const,
      url: toAbsoluteUrl(getListingPath({ itemKind: "tool", slug: tool.slug })),
      releaseDate:
        tool.launchYear && tool.launchWeek
          ? getISOWeekRange(
              tool.launchYear,
              tool.launchWeek
            ).startDate.toISOString()
          : null,
      ...omitEngagementFields(tool, [
        "upvotesCount",
        "viewsCount",
        "commentsCount",
        "buildsCount",
        "submitterState",
      ]),
    }
  }

  return null
}
