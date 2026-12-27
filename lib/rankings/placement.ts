import {
  and,
  eq,
  exists,
  gte,
  inArray,
  isNull,
  or,
  sql,
  type SQL,
} from "drizzle-orm"
import { db } from "@/db"
import { payments, products, tools } from "@/db/schema"
import { PAID_TIERS, TIER } from "@/constants/plans"
import { PAID_PLACEMENT_DAYS } from "@/constants/placement"
import { TIER_SORT_WEIGHT } from "@/constants/rankings"

type ListingTable = typeof tools | typeof products

const DAY_MS = 24 * 60 * 60 * 1000

const DEFAULT_SORTS: readonly string[] = ["likes", "upvotes"]

export const isDefaultSort = (sortBy?: string): boolean =>
  !sortBy || DEFAULT_SORTS.includes(sortBy)

// One rule for the first page and "Load more": paid listings lead the default sort only. A search
// is ordered by best match, and an explicitly chosen sort by exactly what the visitor asked for.
export const usesPaidPlacement = ({
  q,
  sortBy,
}: {
  q?: string
  sortBy?: string
}): boolean => !q?.trim() && isDefaultSort(sortBy)

export const getPaidPlacementStart = (now: Date = new Date()) =>
  new Date(now.getTime() - PAID_PLACEMENT_DAYS * DAY_MS)

// A listing upgraded after its launch gets its full window from the payment date. Listings without
// a booked launch date went live when they were created.
export const isPromotedListing = (table: ListingTable, now?: Date) => {
  const windowStart = getPaidPlacementStart(now)
  const paymentListingId =
    table === tools ? payments.toolId : payments.productId

  return and(
    inArray(table.tier, [...PAID_TIERS]),
    or(
      gte(table.launchDate, windowStart),
      and(isNull(table.launchDate), gte(table.createdAt, windowStart)),
      exists(
        db
          .select({ id: payments.id })
          .from(payments)
          .where(
            and(
              eq(paymentListingId, table.id),
              eq(payments.status, "succeeded"),
              inArray(payments.tier, [...PAID_TIERS]),
              gte(payments.updatedAt, windowStart)
            )
          )
      )
    )
  )
}

const weightLiteral = (tier: keyof typeof TIER_SORT_WEIGHT) =>
  sql.raw(String(TIER_SORT_WEIGHT[tier]))

export const buildPaidPlacement = (
  table: ListingTable,
  organicOrder: SQL[],
  now?: Date
) => {
  const isPromoted = isPromotedListing(table, now)

  return {
    order: sql`case
      when not coalesce(${isPromoted}, false) then ${weightLiteral(TIER.FREE)}
      when ${eq(table.tier, TIER.PREMIUM_PLUS)} then ${weightLiteral(TIER.PREMIUM_PLUS)}
      else ${weightLiteral(TIER.PREMIUM)}
    end`,
    columns: {
      isPromoted: sql<boolean>`coalesce(${isPromoted}, false)`,
      // Window functions run before LIMIT, so the rank is right on every page.
      organicRank:
        sql<number>`row_number() over (order by ${sql.join(organicOrder, sql`, `)})`.mapWith(
          Number
        ),
    },
  }
}
