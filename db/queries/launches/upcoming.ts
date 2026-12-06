import { unstable_cache } from "next/cache"
import { and, asc, eq, gt, isNotNull, or } from "drizzle-orm"
import { db } from "@/db"
import { categories, products, tools, users } from "@/db/schema"
import { getLaunchWeekAvailability } from "@/db/queries/launches/availability"
import { CACHE_REVALIDATE_SECONDS, CACHE_TAGS } from "@/constants/cache"
import { MAX_FREE_LAUNCHES_PER_WEEK, type LaunchItemType } from "@/constants/launches"
import { TIER, type Pricing, type Tier } from "@/constants/plans"
import { formatLaunchWeekDisplay, getCurrentWeek, getISOWeekRange } from "@/utils/iso-weeks"

export interface UpcomingLaunchItem {
  id: string
  itemKind: LaunchItemType
  slug: string
  name: string
  tagline: string
  logoUrl: string | null
  websiteUrl: string
  pricing: Pricing
  tier: Tier
  category: string | null
  categorySlug: string | null
  makerName: string | null
  makerUsername: string | null
  launchYear: number
  launchWeek: number
  createdAt: Date
  updatedAt: Date
}

export interface UpcomingLaunchWeek {
  isoYear: number
  isoWeek: number
  weekLabel: string
  dateRange: string
  startDate: string
  endDate: string
  freeSlotsUsed: number
  freeSlotsRemaining: number
  isFreeFull: boolean
  approvedCount: number
  items: UpcomingLaunchItem[]
}

export interface UpcomingLaunchesSnapshot {
  nextWeek: UpcomingLaunchWeek | null
  slotWeeks: UpcomingLaunchWeek[]
  scheduledWeeks: UpcomingLaunchWeek[]
  totalApprovedUpcoming: number
  lastUpdated: string
}

const TIER_SORT_WEIGHT: Record<Tier, number> = {
  [TIER.PREMIUM_PLUS]: 0,
  [TIER.PREMIUM]: 1,
  [TIER.FREE]: 2,
}

const futureWeekCondition = (
  table: typeof tools | typeof products,
  currentYear: number,
  currentWeek: number
) =>
  and(
    eq(table.status, "approved"),
    eq(table.isDeleted, false),
    isNotNull(table.launchYear),
    isNotNull(table.launchWeek),
    or(
      gt(table.launchYear, currentYear),
      and(eq(table.launchYear, currentYear), gt(table.launchWeek, currentWeek))
    )
  )

const selectUpcomingRows = async (
  table: typeof tools | typeof products,
  itemKind: LaunchItemType,
  currentYear: number,
  currentWeek: number
): Promise<UpcomingLaunchItem[]> => {
  const rows = await db
    .select({
      id: table.id,
      slug: table.slug,
      name: table.name,
      tagline: table.tagline,
      logoUrl: table.logoUrl,
      websiteUrl: table.websiteUrl,
      pricing: table.pricing,
      tier: table.tier,
      category: categories.name,
      categorySlug: categories.slug,
      makerName: users.name,
      makerUsername: users.username,
      launchYear: table.launchYear,
      launchWeek: table.launchWeek,
      createdAt: table.createdAt,
      updatedAt: table.updatedAt,
    })
    .from(table)
    .leftJoin(categories, eq(table.categoryId, categories.id))
    .leftJoin(users, eq(table.submitterId, users.id))
    .where(futureWeekCondition(table, currentYear, currentWeek))
    .orderBy(asc(table.launchYear), asc(table.launchWeek), asc(table.createdAt))

  return rows.map((row) => ({
    ...row,
    itemKind,
    pricing: row.pricing as Pricing,
    tier: row.tier as Tier,
    launchYear: row.launchYear as number,
    launchWeek: row.launchWeek as number,
  }))
}

const sortUpcomingItems = (items: UpcomingLaunchItem[]) =>
  items.sort((a, b) => {
    const tierDiff = (TIER_SORT_WEIGHT[a.tier] ?? 2) - (TIER_SORT_WEIGHT[b.tier] ?? 2)
    if (tierDiff !== 0) return tierDiff
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  })

const weekKey = (year: number, week: number) => `${year}-${week}`

export const getUpcomingLaunchesSnapshot = async (): Promise<UpcomingLaunchesSnapshot> => {
  const { year: currentYear, week: currentWeek } = getCurrentWeek()

  const [availability, toolRows, productRows] = await Promise.all([
    getLaunchWeekAvailability(),
    selectUpcomingRows(tools, "tool", currentYear, currentWeek),
    selectUpcomingRows(products, "product", currentYear, currentWeek),
  ])

  const allItems = [...toolRows, ...productRows]
  const itemsByWeek = new Map<string, UpcomingLaunchItem[]>()
  for (const item of allItems) {
    const key = weekKey(item.launchYear, item.launchWeek)
    const list = itemsByWeek.get(key) ?? []
    list.push(item)
    itemsByWeek.set(key, list)
  }

  const slotWeeksMap = new Map<string, UpcomingLaunchWeek>()

  for (const w of availability.weeks) {
    const key = weekKey(w.isoYear, w.isoWeek)
    const items = sortUpcomingItems(itemsByWeek.get(key) ?? [])
    slotWeeksMap.set(key, {
      isoYear: w.isoYear,
      isoWeek: w.isoWeek,
      weekLabel: w.weekLabel,
      dateRange: w.dateRange,
      startDate: w.startDate,
      endDate: w.endDate,
      freeSlotsUsed: w.freeSlotsUsed,
      freeSlotsRemaining: w.freeSlotsRemaining,
      isFreeFull: w.isFreeFull,
      approvedCount: items.length,
      items,
    })
  }

  for (const [key, rawItems] of itemsByWeek.entries()) {
    if (slotWeeksMap.has(key)) continue
    const items = sortUpcomingItems(rawItems)
    const first = items[0]
    const { startDate, endDate } = getISOWeekRange(first.launchYear, first.launchWeek)
    const { weekLabel, dateRange } = formatLaunchWeekDisplay(first.launchYear, first.launchWeek)
    const freeCount = items.filter((item) => item.tier === TIER.FREE).length
    const freeSlotsRemaining = Math.max(0, MAX_FREE_LAUNCHES_PER_WEEK - freeCount)

    slotWeeksMap.set(key, {
      isoYear: first.launchYear,
      isoWeek: first.launchWeek,
      weekLabel,
      dateRange,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      freeSlotsUsed: freeCount,
      freeSlotsRemaining,
      isFreeFull: freeSlotsRemaining === 0,
      approvedCount: items.length,
      items,
    })
  }

  const allWeeksSorted = [...slotWeeksMap.values()].sort(
    (a, b) => a.isoYear - b.isoYear || a.isoWeek - b.isoWeek
  )
  const horizonKeys = new Set(availability.weeks.map((w) => weekKey(w.isoYear, w.isoWeek)))
  const slotWeeks = allWeeksSorted.filter((w) => horizonKeys.has(weekKey(w.isoYear, w.isoWeek)))
  const scheduledWeeks = allWeeksSorted.filter((w) => w.items.length > 0)

  const lastUpdatedDate =
    allItems.length > 0
      ? allItems.reduce((latest, item) => {
          const candidate = new Date(item.updatedAt ?? item.createdAt)
          return candidate > latest ? candidate : latest
        }, new Date(0))
      : new Date()

  return {
    nextWeek: slotWeeks[0] ?? null,
    slotWeeks,
    scheduledWeeks,
    totalApprovedUpcoming: allItems.length,
    lastUpdated: lastUpdatedDate.toISOString(),
  }
}

export const getCachedUpcomingLaunchesSnapshot = unstable_cache(
  getUpcomingLaunchesSnapshot,
  [CACHE_TAGS.WEEKLY_LAUNCHES, "upcoming"],
  {
    revalidate: CACHE_REVALIDATE_SECONDS.RANKINGS,
    tags: [CACHE_TAGS.WEEKLY_LAUNCHES],
  }
)
