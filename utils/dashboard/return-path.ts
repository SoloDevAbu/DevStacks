import { DASHBOARD_LISTING_PARAMS } from "@/constants/routes"

export type ListingLinkParams = Record<string, string | string[] | undefined>

// Rebuilds the address of an email link (?badge=<slug> or ?upgrade=<slug>) for the trip through
// sign-in. The path comes from our own routes and only these parameters are copied, encoded, so a
// crafted link can never send a maker to another site. Returns null when it isn't an email link.
export const getListingLinkReturnPath = (
  path: string,
  searchParams: ListingLinkParams
): string | null => {
  const params = new URLSearchParams()
  for (const name of Object.values(DASHBOARD_LISTING_PARAMS)) {
    const slug = searchParams[name]
    if (typeof slug === "string" && slug) params.set(name, slug)
  }
  return params.size > 0 ? `${path}?${params}` : null
}
