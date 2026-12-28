import { cache } from "react"
import { eq, sql } from "drizzle-orm"
import { db } from "@/db"
import { listingClaims, listingRevisions } from "@/db/schema"
import { CLAIM_STATUS } from "@/constants/claims"
import { MAX_FREE_LAUNCHES_PER_WEEK } from "@/constants/launches"
import { SUBMISSION_STATUS } from "@/constants/moderation"
import { countFreeLaunchesBooked } from "@/db/queries/launches/availability"
import { pendingListingCount } from "@/db/queries/admin/submissions"
import { countPendingFreeLaunches } from "@/db/queries/admin/rewards"
import { countStoriesToReview } from "@/db/queries/admin/stories"
import { sumSucceededPaymentsSince } from "@/db/queries/admin/payments"
import { getRecentAdminActions } from "@/db/queries/admin/audit"
import { getISOWeek, getISOWeekRange } from "@/utils/iso-weeks"

const RECENT_AUDIT_ENTRIES = 8

// One round trip: a Worker request has two connections, and each query costs CPU time to build.
const countPendingRows = async () => {
  const [row] = await db.execute<Record<"submissions" | "edits" | "claims", number>>(sql`
    SELECT
      (${pendingListingCount("tool")} + ${pendingListingCount("product")})::int AS submissions,
      ${db.$count(listingRevisions, eq(listingRevisions.status, SUBMISSION_STATUS.PENDING))}::int AS edits,
      ${db.$count(listingClaims, eq(listingClaims.status, CLAIM_STATUS.PENDING))}::int AS claims`)
  return row
}

// The admin layout and the overview both show these, so one request reads them once.
export const getAdminPendingCounts = cache(async () => {
  const [{ submissions, edits, claims }, stories, rewards] = await Promise.all([
    countPendingRows(),
    countStoriesToReview(),
    countPendingFreeLaunches(),
  ])
  return { submissions, stories, edits, claims, rewards }
})

export type AdminPendingCounts = Awaited<ReturnType<typeof getAdminPendingCounts>>

export const getAdminOverview = async (now: Date = new Date()) => {
  const { isoYear, isoWeek } = getISOWeek(now)
  const { startDate: weekStart } = getISOWeekRange(isoYear, isoWeek)
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))

  const [pending, freeSlotsUsed, revenueWeek, revenueMonth, recentAudit] =
    await Promise.all([
      getAdminPendingCounts(),
      countFreeLaunchesBooked(isoYear, isoWeek),
      sumSucceededPaymentsSince(weekStart),
      sumSucceededPaymentsSince(monthStart),
      getRecentAdminActions(RECENT_AUDIT_ENTRIES),
    ])

  return {
    pending,
    week: { isoYear, isoWeek, freeSlotsUsed, freeSlotsTotal: MAX_FREE_LAUNCHES_PER_WEEK },
    revenueWeek,
    revenueMonth,
    recentAudit,
  }
}
