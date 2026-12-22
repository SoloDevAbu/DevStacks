import { getLaunchWeekAvailability } from "@/db/queries/launches/availability"
import type { SubmitWeek } from "@/constants/routes"
import {
  getSoonerOffer,
  getSoonerWeeks,
  type OfferListing,
} from "@/utils/launches/sooner-offer"

// The offer for each listing that has one, by listing id. Availability is read at most once, and
// not at all when no listing could have an offer. An offer is an extra, so a failed read never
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
    const { weeks } = await getLaunchWeekAvailability()
    return new Map(
      candidates.flatMap((listing) => {
        const offer = getSoonerOffer({ listing, weeks, now })
        return offer ? [[listing.id, offer] as const] : []
      })
    )
  } catch (error) {
    console.error("[Sooner offers] Could not read launch availability:", error)
    return new Map()
  }
}

export const findSoonerOffer = async (
  listing: OfferListing & { id: string }
): Promise<SubmitWeek | null> =>
  (await findSoonerOffers([listing])).get(listing.id) ?? null
