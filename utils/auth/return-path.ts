// Turns a post-sign-in address into a path on this site, or undefined when it leads elsewhere.
// Resolving can still leave a path like "//host" (from "/.//host"), which browsers read as another
// site, so the result is checked as well as the origin.
export const getSameSitePath = (
  address: string | undefined,
  siteOrigin: string
): string | undefined => {
  if (!address) return undefined
  try {
    const { origin, pathname, search, hash } = new URL(address, siteOrigin)
    const isSameSite =
      origin === siteOrigin &&
      pathname.startsWith("/") &&
      !pathname.startsWith("//")
    return isSameSite ? `${pathname}${search}${hash}` : undefined
  } catch {
    return undefined
  }
}
