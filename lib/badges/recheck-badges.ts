import { BADGE_CHECK } from "@/constants/badges"
import {
  getListingsDueForBadgeCheck,
  saveBadgeCheck,
  type BadgeListing,
} from "@/db/queries/badges/badge-listings"
import { getNextBadgeState } from "@/lib/badges/badge-state"
import { checkBadgeLink } from "@/lib/badges/check-link"
import { revalidateEntityPath } from "@/lib/cache/revalidate"
import { getListingPath } from "@/utils/urls"

export const revalidateBadgeListing = (
  listing: Pick<BadgeListing, "itemKind" | "slug">
) => revalidateEntityPath(getListingPath(listing))

const recheckBadge = async (listing: BadgeListing, checkedAt: Date) => {
  const outcome = await checkBadgeLink({
    pageUrl: listing.badgeUrl ?? listing.websiteUrl,
    websiteUrl: listing.websiteUrl,
    listingPath: getListingPath(listing),
  })
  const update = getNextBadgeState(
    listing.badgeCheckFailures,
    outcome,
    checkedAt
  )

  await saveBadgeCheck(listing, update)

  const wasRemoved = update.badgeVerified === false
  if (wasRemoved) revalidateBadgeListing(listing)

  return { slug: listing.slug, outcome, wasRemoved }
}

export const recheckDueBadges = async (
  now = new Date(),
  limit: number = BADGE_CHECK.BATCH_SIZE
) => {
  const due = await getListingsDueForBadgeCheck(now, limit)
  const results: Awaited<ReturnType<typeof recheckBadge>>[] = []

  for (let i = 0; i < due.length; i += BADGE_CHECK.CONCURRENCY) {
    const batch = due.slice(i, i + BADGE_CHECK.CONCURRENCY)
    results.push(
      ...(await Promise.all(batch.map((item) => recheckBadge(item, now))))
    )
  }

  return results
}
