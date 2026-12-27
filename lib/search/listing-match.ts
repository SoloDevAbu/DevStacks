import { ilike, or, sql, type SQL } from "drizzle-orm"
import { categories, type products, type tools } from "@/db/schema"
import {
  escapeLikePattern,
  toCompactText,
  toWebsiteAddress,
} from "@/utils/search-text"

type ListingTable = typeof tools | typeof products

// Lower is better. The order decides which listing a searcher sees first.
export const MATCH_RANK = {
  EXACT: 0,
  STARTS_WITH: 1,
  IN_NAME: 2,
  IN_SUMMARY: 3,
  ELSEWHERE: 4,
} as const

// SQL twins of toCompactText and toWebsiteAddress.
const compactName = (table: ListingTable) =>
  sql`regexp_replace(lower(${table.name}), '[[:space:]._-]+', '', 'g')`

const websiteAddress = (table: ListingTable) =>
  sql`regexp_replace(lower(${table.websiteUrl}), '^https?://(www[.])?', '')`

const rankLiteral = (rank: number) => sql.raw(String(rank))

// Needs `categories` joined in the query that uses it. The caller settles ties inside one rank.
export const buildListingMatch = (
  table: ListingTable,
  query: string
): { condition: SQL; rank: SQL<number> } | null => {
  const text = query.trim()
  if (!text) return null

  const contains = `%${escapeLikePattern(text)}%`
  const compact = toCompactText(text)
  const address = toWebsiteAddress(text)
  const addressPattern = address && escapeLikePattern(address)

  const isExact = or(
    ilike(table.name, escapeLikePattern(text)),
    compact ? sql`${compactName(table)} = ${compact}` : undefined,
    address
      ? sql`regexp_replace(${websiteAddress(table)}, '/*([?#].*)?$', '') = ${address}`
      : undefined
  )!
  const startsWith = or(
    ilike(table.name, `${escapeLikePattern(text)}%`),
    compact
      ? sql`${compactName(table)} like ${`${escapeLikePattern(compact)}%`}`
      : undefined,
    addressPattern
      ? sql`${websiteAddress(table)} like ${`${addressPattern}%`}`
      : undefined
  )!
  const inName = ilike(table.name, contains)
  const inSummary = or(
    ilike(table.tagline, contains),
    ilike(table.keywords, contains),
    ilike(categories.name, contains)
  )!

  return {
    condition: or(
      startsWith,
      inName,
      inSummary,
      ilike(table.description, contains),
      ilike(table.problemStatement, contains),
      ilike(table.solution, contains),
      ilike(table.targetAudience, contains)
    )!,
    rank: sql<number>`case
      when ${isExact} then ${rankLiteral(MATCH_RANK.EXACT)}
      when ${startsWith} then ${rankLiteral(MATCH_RANK.STARTS_WITH)}
      when ${inName} then ${rankLiteral(MATCH_RANK.IN_NAME)}
      when ${inSummary} then ${rankLiteral(MATCH_RANK.IN_SUMMARY)}
      else ${rankLiteral(MATCH_RANK.ELSEWHERE)}
    end`.mapWith(Number),
  }
}
