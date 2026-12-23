import { and, desc, eq, gte, inArray, or, sql } from "drizzle-orm"
import { db } from "@/db"
import { payments } from "@/db/schema"
import { getLaunchWeekAvailability } from "@/db/queries/launches/availability"
import { SOONER_OFFER_CHECKOUT_PAUSE_MINUTES } from "@/constants/launches"
import type { SubmitWeek } from "@/constants/routes"
import {
  getSoonerOffer,
  getSoonerWeeks,
  type OfferListing,
} from "@/utils/launches/sooner-offer"

// Listings whose newest payment was started a short while ago and has no result yet.
const getListingsBeingPaid = async (
  listingIds: string[],
  now: Date
): Promise<Set<string>> => {
  const since = new Date(
    now.getTime() - SOONER_OFFER_CHECKOUT_PAUSE_MINUTES * 60 * 1000
  )
  const listingId = sql<string>`coalesce(${payments.productId}, ${payments.toolId})`
  const newest = await db
    .selectDistinctOn([listingId], { listingId, status: payments.status })
    .from(payments)
    .where(
      and(
        eq(payments.paymentType, "listing"),
        gte(payments.createdAt, since),
        or(
          inArray(payments.productId, listingIds),
          inArray(payments.toolId, listingIds)
        )
      )
    )
    .orderBy(listingId, desc(payments.createdAt))
  return new Set(
    newest
      .filter(({ status }) => status === "pending")
      .map((payment) => payment.listingId)
  )
}

// The offer for each listing that has one, by listing id. Availability and open payments are read
// once for the whole list, and not at all when no listing could have an offer. An offer is an extra, so a failed read never
// stops the page or email that asked for it.
export const findSoonerOffers = async (
  listings: readonly (OfferListing & { id: string })[],
  now: Date = new Date()
): Promise<Map<string, SubmitWeek>> => {
  const candidates = listings.filter(
    (listing) => getSoonerWeeks(listing, now).length > 0
  )
  if (candidates.length === 0) return new Map()

  try {
    const [{ weeks }, beingPaid] = await Promise.all([
      getLaunchWeekAvailability(),
      getListingsBeingPaid(
        candidates.map(({ id }) => id),
        now
      ),
    ])
    return new Map(
      candidates.flatMap((listing) => {
        if (beingPaid.has(listing.id)) return []
        const offer = getSoonerOffer({ listing, weeks, now })
        return offer ? [[listing.id, offer] as const] : []
      })
    )
  } catch (error) {
    console.error("[Sooner offers] Could not read availability or payments:", error)
    return new Map()
  }
}

export const findSoonerOffer = async (
  listing: OfferListing & { id: string }
): Promise<SubmitWeek | null> =>
  (await findSoonerOffers([listing])).get(listing.id) ?? null
