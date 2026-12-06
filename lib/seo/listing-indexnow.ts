import { hasLaunched } from "@/lib/catalog/visibility"
import { ROUTES } from "@/constants/routes"
import { submitToIndexNow } from "@/lib/seo/indexnow"
import { getListingPath } from "@/utils/urls"

interface ChangedListing {
  slug: string
  status?: string | null
  isDeleted?: boolean | null
  launchYear?: number | null
  launchWeek?: number | null
}

// Approved listings (live or scheduled for an upcoming week) are publicly reachable, so edits and
// soft-deletions are announced via IndexNow. Pending and rejected submissions stay private.
export const pingListingChange = async (
  itemKind: "tool" | "product",
  listing: ChangedListing | null | undefined
) => {
  if (!listing || listing.status !== "approved") {
    return
  }
  const paths = [getListingPath({ itemKind, slug: listing.slug })]
  if (!hasLaunched(listing)) {
    paths.push(ROUTES.UPCOMING)
  }
  await submitToIndexNow(paths)
}
