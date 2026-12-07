import { INDEX_THRESHOLDS } from "@/constants/indexing"
import { SITE_CONFIG } from "@/constants/site"
import type { MakerProfile } from "@/types/entities"

const listNames = (names: readonly string[]): string => {
  if (names.length === 0) return ""
  if (names.length === 1) return names[0]
  if (names.length === 2) return `${names[0]} and ${names[1]}`
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`
}

export const collectMakerTopics = (
  maker: Pick<MakerProfile, "tools" | "products">,
  limit = 10
): string[] => {
  const topics = new Set<string>()
  for (const item of [...maker.tools, ...maker.products]) {
    if (item.category) topics.add(item.category)
    for (const platform of item.platforms ?? []) {
      if (platform) topics.add(platform)
    }
    for (const tag of item.tags ?? []) {
      if (tag) topics.add(tag)
    }
    if (topics.size >= limit) break
  }
  return [...topics].slice(0, limit)
}

export const buildMakerSummary = (
  maker: Pick<
    MakerProfile,
    "name" | "username" | "bio" | "description" | "tools" | "products"
  >,
  displayName: string
): string => {
  const explicitBio = maker.bio?.trim()
  const explicitDescription = maker.description?.trim()

  if (
    explicitDescription &&
    explicitDescription.length >= INDEX_THRESHOLDS.MAKER_MIN_BIO_LENGTH
  ) {
    return explicitDescription
  }
  if (
    explicitBio &&
    explicitBio.length >= INDEX_THRESHOLDS.MAKER_MIN_BIO_LENGTH
  ) {
    return explicitBio
  }

  const launchedItems = [...maker.products, ...maker.tools]
  if (launchedItems.length === 0) {
    return (
      explicitBio ||
      explicitDescription ||
      `Explore developer tools and software products launched by ${displayName} on ${SITE_CONFIG.name}.`
    )
  }

  const featured = launchedItems.slice(0, 3)
  const itemSummary = featured
    .map((item) =>
      item.tagline ? `${item.name} (${item.tagline})` : item.name
    )
    .join("; ")

  const categories = [
    ...new Set(
      launchedItems.map((item) => item.category).filter(Boolean) as string[]
    ),
  ].slice(0, 3)

  const categoryPhrase =
    categories.length > 0 ? ` across ${listNames(categories)}` : ""

  const countParts = [
    maker.products.length > 0 &&
      `${maker.products.length} ${maker.products.length === 1 ? "product" : "products"}`,
    maker.tools.length > 0 &&
      `${maker.tools.length} developer ${maker.tools.length === 1 ? "tool" : "tools"}`,
  ].filter(Boolean)

  const prefix = explicitBio ? `${explicitBio} — ` : ""
  return `${prefix}${displayName} (@${maker.username}) has launched ${listNames(countParts as string[])}${categoryPhrase} on ${SITE_CONFIG.name}, including ${itemSummary}.`
}
