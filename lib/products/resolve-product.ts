import { cache } from "react"
import { getProductBySlug } from "@/db/queries/products/get"
import {
  hasLaunched,
  isApprovedListing,
  isPubliclyVisible,
} from "@/lib/catalog/visibility"
import type { DbProduct } from "@/types/entities"

export interface FullProduct extends DbProduct {
  description: string
  problemStatement?: string | null
  solution?: string | null
  uniqueValue?: string | null
  websiteUrl: string
  githubUrl?: string | null
  twitterUrl?: string | null
  linkedinUrl?: string | null
  discordUrl?: string | null
  appStoreUrl?: string | null
  playStoreUrl?: string | null
  chromeExtensionUrl?: string | null
  keywords?: string | null
  targetAudience?: string | null
  metaTitle?: string | null
  metaDescription?: string | null
  aiContext?: string | null
  geoTarget?: string | null
  asoCategory?: string | null
  platforms: string[]
  launchYear?: number | null
  launchWeek?: number | null
  submitterState?: string | null
  createdAt?: Date
  updatedAt?: Date
}

const mapFullProduct = (
  dbProduct: NonNullable<Awaited<ReturnType<typeof getProductBySlug>>>
): FullProduct =>
  ({
    ...dbProduct,
    pricing: dbProduct.pricing as FullProduct["pricing"],
    tier: dbProduct.tier as FullProduct["tier"],
    platforms: dbProduct.platforms ?? [],
    tags: dbProduct.tags ?? [],
  }) as FullProduct

const loadProductWithGuard = async (
  slug: string,
  allow: (product: NonNullable<Awaited<ReturnType<typeof getProductBySlug>>>) => boolean
): Promise<FullProduct | null> => {
  try {
    const dbProduct = await getProductBySlug(slug)
    if (dbProduct && allow(dbProduct)) {
      return mapFullProduct(dbProduct)
    }
  } catch {
    return null
  }
  return null
}

export const resolveProduct = cache(
  async (slug: string): Promise<FullProduct | null> =>
    loadProductWithGuard(slug, isApprovedListing)
)

export const resolveLaunchedProduct = cache(
  async (slug: string): Promise<FullProduct | null> =>
    loadProductWithGuard(slug, isPubliclyVisible)
)

export const resolveUpcomingProduct = cache(
  async (slug: string): Promise<FullProduct | null> =>
    loadProductWithGuard(
      slug,
      (product) => isApprovedListing(product) && !hasLaunched(product)
    )
)
