import { db } from "@/db"
import { launches, products, tools } from "@/db/schema"
import { and, asc, eq, gt, isNull, ne, or, sql } from "drizzle-orm"
import { LAUNCH_STATUS, MAX_FREE_LAUNCHES_PER_WEEK } from "@/constants/launches"
import { SUBMISSION_STATUS } from "@/constants/moderation"
import { TIER } from "@/constants/plans"
import {
  getUpcomingLaunchWeeks,
  formatLaunchWeekDisplay,
} from "@/utils/iso-weeks"

export interface LaunchWeekAvailability {
  isoYear: number
  isoWeek: number
  startDate: string
  endDate: string
  weekLabel: string
  dateRange: string
  freeSlotsUsed: number
  freeSlotsRemaining: number
  isFreeFull: boolean
}

const activeFreeLaunchConditions = () => [
  eq(launches.tier, TIER.FREE),
  ne(launches.status, SUBMISSION_STATUS.REJECTED),
  ne(launches.launchStatus, LAUNCH_STATUS.CANCELLED),
  or(isNull(tools.id), eq(tools.isDeleted, false)),
  or(isNull(products.id), eq(products.isDeleted, false)),
]

export const getLaunchWeekAvailability = async (
  client: Pick<typeof db, "select"> = db
): Promise<{
  weeks: LaunchWeekAvailability[]
}> => {
  const upcomingWeeks = getUpcomingLaunchWeeks()

  if (upcomingWeeks.length === 0) {
    return { weeks: [] }
  }

  // Count free listings booked in launches table where status is not rejected and listing is active
  const bookedCounts = await client
    .select({
      isoYear: launches.isoYear,
      isoWeek: launches.isoWeek,
      count: sql<number>`count(${launches.id})::int`,
    })
    .from(launches)
    .leftJoin(tools, eq(launches.toolId, tools.id))
    .leftJoin(products, eq(launches.productId, products.id))
    .where(and(...activeFreeLaunchConditions()))
    .groupBy(launches.isoYear, launches.isoWeek)

  const bookedMap = new Map<string, number>()
  for (const row of bookedCounts) {
    bookedMap.set(`${row.isoYear}-${row.isoWeek}`, row.count)
  }

  const weeks: LaunchWeekAvailability[] = upcomingWeeks.map((w) => {
    const freeSlotsUsed = bookedMap.get(`${w.isoYear}-${w.isoWeek}`) ?? 0
    const freeSlotsRemaining = Math.max(
      0,
      MAX_FREE_LAUNCHES_PER_WEEK - freeSlotsUsed
    )
    const { weekLabel, dateRange } = formatLaunchWeekDisplay(
      w.isoYear,
      w.isoWeek
    )

    return {
      isoYear: w.isoYear,
      isoWeek: w.isoWeek,
      startDate: w.startDate.toISOString(),
      endDate: w.endDate.toISOString(),
      weekLabel,
      dateRange,
      freeSlotsUsed,
      freeSlotsRemaining,
      isFreeFull: freeSlotsRemaining === 0,
    }
  })

  return { weeks }
}

// Rejected or soft-deleted launches don't hold a free slot.
export const countFreeLaunchesBooked = async (
  isoYear: number,
  isoWeek: number,
  client: Pick<typeof db, "select"> = db
) => {
  const [booked] = await client
    .select({ count: sql<number>`count(${launches.id})::int` })
    .from(launches)
    .leftJoin(tools, eq(launches.toolId, tools.id))
    .leftJoin(products, eq(launches.productId, products.id))
    .where(
      and(
        eq(launches.isoYear, isoYear),
        eq(launches.isoWeek, isoWeek),
        ...activeFreeLaunchConditions()
      )
    )
  return booked?.count ?? 0
}

// Start dates of the maker's free launches whose week hasn't started, earliest first.
export const getWaitingFreeLaunchDates = async (
  userId: string,
  client: Pick<typeof db, "select"> = db,
  now: Date = new Date()
): Promise<Date[]> => {
  const waiting = await client
    .select({ startDate: launches.startDate })
    .from(launches)
    .leftJoin(tools, eq(launches.toolId, tools.id))
    .leftJoin(products, eq(launches.productId, products.id))
    .where(
      and(
        eq(launches.submitterId, userId),
        gt(launches.startDate, now),
        ...activeFreeLaunchConditions()
      )
    )
    .orderBy(asc(launches.startDate))
  return waiting.map(({ startDate }) => startDate)
}
