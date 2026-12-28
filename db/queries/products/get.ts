import { db } from "@/db"
import { products, users, categories, productTools, tools } from "@/db/schema"
import { and, eq, inArray, ne, sql } from "drizzle-orm"
import type { DbProduct, ProductBuiltWith } from "@/types/entities"
import { launchedByNow } from "@/lib/catalog/visibility"
import { rotateAfter } from "@/db/queries/rotation"
import { getSlugLookupForms } from "@/utils/slug"

export const getProductLaunchTargetBySlug = async (slug: string) => {
  const [product] = await db
    .select({
      id: products.id,
      status: products.status,
      isDeleted: products.isDeleted,
      launchYear: products.launchYear,
      launchWeek: products.launchWeek,
      submitterId: products.submitterId,
      createdAt: products.createdAt,
    })
    .from(products)
    .where(
      and(
        inArray(products.slug, getSlugLookupForms(slug)),
        eq(products.isDeleted, false)
      )
    )
    .limit(1)

  return product ?? null
}

export const getProductBySlug = async (slug: string) => {
  const [product] = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      tagline: products.tagline,
      description: products.description,
      problemStatement: products.problemStatement,
      solution: products.solution,
      uniqueValue: products.uniqueValue,
      websiteUrl: products.websiteUrl,
      logoUrl: products.logoUrl,
      githubUrl: products.githubUrl,
      twitterUrl: products.twitterUrl,
      linkedinUrl: products.linkedinUrl,
      discordUrl: products.discordUrl,
      appStoreUrl: products.appStoreUrl,
      playStoreUrl: products.playStoreUrl,
      chromeExtensionUrl: products.chromeExtensionUrl,
      keywords: products.keywords,
      targetAudience: products.targetAudience,
      metaTitle: products.metaTitle,
      metaDescription: products.metaDescription,
      aiContext: products.aiContext,
      geoTarget: products.geoTarget,
      asoCategory: products.asoCategory,
      tags: products.tags,
      platforms: products.platforms,
      pricing: products.pricing,
      tier: products.tier,
      badgeVerified: products.badgeVerified,
      status: products.status,
      launchYear: products.launchYear,
      launchWeek: products.launchWeek,
      likesCount: products.likesCount,
      commentsCount: products.commentsCount,
      viewsCount: products.viewsCount,
      images: products.images,
      demoVideoUrl: products.demoVideoUrl,
      useCases: products.useCases,
      categoryId: products.categoryId,
      category: categories.name,
      categorySlug: categories.slug,
      isDeleted: products.isDeleted,
      deletedAt: products.deletedAt,
      createdAt: products.createdAt,
      updatedAt: products.updatedAt,
      submitterId: products.submitterId,
      submitterName: users.name,
      submitterUsername: users.username,
      submitterCountry: users.country,
      submitterState: users.state,
      submitterAvatarUrl: sql<
        string | null
      >`COALESCE(${users.image}, ${users.avatarUrl})`,
      submitter: {
        id: users.id,
        name: users.name,
        username: users.username,
        country: users.country,
        state: users.state,
        avatarUrl: sql<
          string | null
        >`COALESCE(${users.image}, ${users.avatarUrl})`,
      },
    })
    .from(products)
    .leftJoin(users, eq(products.submitterId, users.id))
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(
      and(
        inArray(products.slug, getSlugLookupForms(slug)),
        eq(products.isDeleted, false)
      )
    )
    .limit(1)

  if (!product) return null

  const builtWithTools = await getProductBuiltWithTools(product.id)

  return {
    ...product,
    builtWithTools,
  }
}

export const getProductBuiltWithTools = async (
  productId: string
): Promise<ProductBuiltWith[]> => {
  const rows = await db
    .select({
      name: productTools.name,
      toolId: productTools.toolId,
      toolSlug: tools.slug,
    })
    .from(productTools)
    .leftJoin(tools, eq(productTools.toolId, tools.id))
    .where(eq(productTools.productId, productId))

  return rows.map((row) => ({
    name: row.name,
    toolSlug: row.toolSlug ?? null,
    toolId: row.toolId ?? null,
  }))
}

export const getRelatedProducts = async (
  categoryId: string | null | undefined,
  currentProductId: string,
  limit = 4
): Promise<DbProduct[]> => {
  if (!categoryId) return []
  try {
    const rows = await db
      .select({
        id: products.id,
        slug: products.slug,
        name: products.name,
        tagline: products.tagline,
        description: products.description,
        websiteUrl: products.websiteUrl,
        logoUrl: products.logoUrl,
        pricing: products.pricing,
        tier: products.tier,
        badgeVerified: products.badgeVerified,
        likesCount: products.likesCount,
        commentsCount: products.commentsCount,
        viewsCount: products.viewsCount,
        categoryId: products.categoryId,
        category: categories.name,
        categorySlug: categories.slug,
        createdAt: products.createdAt,
        tags: products.tags,
        platforms: products.platforms,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .where(
        and(
          eq(products.status, "approved"),
          launchedByNow(products),
          eq(products.isDeleted, false),
          eq(products.categoryId, categoryId),
          ne(products.id, currentProductId)
        )
      )
      .orderBy(...rotateAfter(products.id, currentProductId))
      .limit(limit)

    return rows as unknown as DbProduct[]
  } catch {
    return []
  }
}
