import { db } from "@/db"
import { products, tools, users } from "@/db/schema"
import { getCleanDomain, normalizeCanonicalUrl } from "@/utils/urls"
import { and, eq, ilike, isNull, ne, or } from "drizzle-orm"
import type { LaunchItemType } from "@/constants/launches"

export type DbClient = Pick<typeof db, "select" | "insert" | "update" | "delete" | "execute">

export interface ActiveListingMatch {
  id: string
  slug: string
  name: string
  itemType: LaunchItemType
  status: "pending" | "approved"
  websiteUrl: string
  makerName: string | null
  isOwner: boolean
}

export interface FindActiveListingOptions {
  currentUserId?: string | null
  currentUserEmail?: string | null
  excludeId?: string
  excludeItemType?: LaunchItemType
  client?: DbClient
}

export class DuplicateListingUrlError extends Error {
  readonly code = "URL_ALREADY_EXISTS"
  readonly existingListing: ActiveListingMatch

  constructor(existingListing: ActiveListingMatch) {
    super(`This website URL has already been submitted as ${existingListing.name}.`)
    this.name = "DuplicateListingUrlError"
    this.existingListing = existingListing
  }
}

export const sanitizeMakerName = (name: string | null): string | null => {
  const trimmed = name?.trim()
  if (!trimmed || trimmed.includes("@")) return null
  return trimmed
}

export const toPublicListingConflict = (
  listing: ActiveListingMatch
): ActiveListingMatch => {
  if (listing.isOwner || listing.status === "approved") {
    return listing
  }
  return {
    ...listing,
    slug: "",
  }
}

const escapeLikePattern = (value: string): string =>
  value.replace(/[\\%_]/g, (ch) => `\\${ch}`)

export const isMatchOwnedByUser = ({
  submitterId,
  submitterEmail,
  currentUserId,
  currentUserEmail,
}: {
  submitterId: string | null
  submitterEmail: string | null
  currentUserId?: string | null
  currentUserEmail?: string | null
}): boolean => {
  if (currentUserId && submitterId && submitterId === currentUserId) {
    return true
  }
  if (
    currentUserEmail &&
    submitterEmail &&
    submitterEmail.trim().toLowerCase() === currentUserEmail.trim().toLowerCase()
  ) {
    return true
  }
  return false
}

const findInTable = async ({
  table,
  itemType,
  normalizedUrl,
  domain,
  pathname,
  options,
}: {
  table: typeof products | typeof tools
  itemType: LaunchItemType
  normalizedUrl: string
  domain: string | null
  pathname: string
  options?: FindActiveListingOptions
}): Promise<ActiveListingMatch | null> => {
  const client = options?.client ?? db
  const baseConditions = [
    eq(table.isDeleted, false),
    ne(table.status, "rejected"),
  ]

  if (options?.excludeId && options?.excludeItemType === itemType) {
    baseConditions.push(ne(table.id, options.excludeId))
  }

  const selectShape = {
    id: table.id,
    slug: table.slug,
    name: table.name,
    status: table.status,
    websiteUrl: table.websiteUrl,
    normalizedWebsiteUrl: table.normalizedWebsiteUrl,
    submitterId: table.submitterId,
    makerName: users.name,
    makerEmail: users.email,
  }

  // Fast indexed lookup on normalized_website_url first
  const [indexedMatch] = await client
    .select(selectShape)
    .from(table)
    .leftJoin(users, eq(table.submitterId, users.id))
    .where(and(...baseConditions, eq(table.normalizedWebsiteUrl, normalizedUrl)))
    .limit(1)

  let matched: typeof indexedMatch | undefined = indexedMatch

  // Fallback for legacy un-backfilled rows (normalized_website_url IS NULL)
  if (!matched) {
    const legacyConditions = [...baseConditions, isNull(table.normalizedWebsiteUrl)]
    if (domain) {
      const escDomain = escapeLikePattern(domain)
      legacyConditions.push(
        or(
          ilike(table.websiteUrl, `https://${escDomain}`),
          ilike(table.websiteUrl, `https://${escDomain}/%`),
          ilike(table.websiteUrl, `https://${escDomain}?%`),
          ilike(table.websiteUrl, `https://www.${escDomain}`),
          ilike(table.websiteUrl, `https://www.${escDomain}/%`),
          ilike(table.websiteUrl, `https://www.${escDomain}?%`),
          ilike(table.websiteUrl, `http://${escDomain}`),
          ilike(table.websiteUrl, `http://${escDomain}/%`),
          ilike(table.websiteUrl, `http://www.${escDomain}`),
          ilike(table.websiteUrl, `http://www.${escDomain}/%`)
        )!
      )
      if (pathname && pathname !== "/") {
        legacyConditions.push(
          ilike(table.websiteUrl, `%${escapeLikePattern(pathname)}%`)
        )
      }
    }

    const legacyRows = await client
      .select(selectShape)
      .from(table)
      .leftJoin(users, eq(table.submitterId, users.id))
      .where(and(...legacyConditions))

    matched = legacyRows.find((row) => {
      const rowNormalized =
        row.normalizedWebsiteUrl || normalizeCanonicalUrl(row.websiteUrl)
      return rowNormalized === normalizedUrl
    })
  }

  if (!matched) return null

  return {
    id: matched.id,
    slug: matched.slug,
    name: matched.name,
    itemType,
    status: matched.status as "pending" | "approved",
    websiteUrl: matched.websiteUrl,
    makerName: sanitizeMakerName(matched.makerName),
    isOwner: isMatchOwnedByUser({
      submitterId: matched.submitterId,
      submitterEmail: matched.makerEmail,
      currentUserId: options?.currentUserId,
      currentUserEmail: options?.currentUserEmail,
    }),
  }
}

export const findActiveListingByUrl = async (
  rawUrl: string,
  options?: FindActiveListingOptions
): Promise<{
  exists: boolean
  normalizedUrl: string
  listing: ActiveListingMatch | null
}> => {
  const normalizedUrl = normalizeCanonicalUrl(rawUrl)
  if (!normalizedUrl) {
    return { exists: false, normalizedUrl: "", listing: null }
  }

  const domain = getCleanDomain(normalizedUrl)
  let pathname = ""
  try {
    pathname = new URL(normalizedUrl).pathname
  } catch {
    pathname = ""
  }

  let listing: ActiveListingMatch | null = null
  if (options?.client) {
    const productMatch = await findInTable({
      table: products,
      itemType: "product",
      normalizedUrl,
      domain,
      pathname,
      options,
    })
    listing =
      productMatch ??
      (await findInTable({
        table: tools,
        itemType: "tool",
        normalizedUrl,
        domain,
        pathname,
        options,
      }))
  } else {
    const [productMatch, toolMatch] = await Promise.all([
      findInTable({
        table: products,
        itemType: "product",
        normalizedUrl,
        domain,
        pathname,
        options,
      }),
      findInTable({
        table: tools,
        itemType: "tool",
        normalizedUrl,
        domain,
        pathname,
        options,
      }),
    ])
    listing = productMatch ?? toolMatch ?? null
  }

  return {
    exists: listing !== null,
    normalizedUrl,
    listing,
  }
}
