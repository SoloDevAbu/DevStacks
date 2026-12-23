import { adWeeks } from "@/db/schema"
import type { DbClient } from "@/db/queries/listings/check-url"
import { AD_HOLD_DURATION_MINUTES, type AdPlacement } from "@/constants/ads"
import { and, eq, ne, sql } from "drizzle-orm"

// An unpaid booking holds its slot only for a few minutes, so abandoned checkouts free it again.
export const holdsAdSlot = () =>
  sql`(${adWeeks.status} = 'active' OR (${adWeeks.status} = 'pending_payment' AND ${adWeeks.createdAt} > NOW() - (${AD_HOLD_DURATION_MINUTES} || ' minutes')::interval))`

// The lock lasts until the transaction ends, so the count stays true while a slot is taken. Lock
// several weeks in date order, or two transactions can wait for each other.
export const lockAndCountAdSlots = async (
  client: DbClient,
  {
    placement,
    isoYear,
    isoWeek,
    ignoreAdId,
  }: {
    placement: AdPlacement
    isoYear: number
    isoWeek: number
    ignoreAdId?: string
  }
): Promise<number> => {
  await client.execute(
    sql`SELECT pg_advisory_xact_lock(hashtext(${`ad_slot:${placement}:${isoYear}:${isoWeek}`}))`
  )
  const [result] = await client
    .select({ count: sql<number>`count(${adWeeks.id})::int` })
    .from(adWeeks)
    .where(
      and(
        eq(adWeeks.placement, placement),
        eq(adWeeks.isoYear, isoYear),
        eq(adWeeks.isoWeek, isoWeek),
        holdsAdSlot(),
        ignoreAdId ? ne(adWeeks.adId, ignoreAdId) : undefined
      )
    )
  return result?.count ?? 0
}
