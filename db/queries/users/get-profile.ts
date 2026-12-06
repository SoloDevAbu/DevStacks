import { cache } from "react"
import { db } from "@/db"
import { users, makerFaqs, tools, products, categories } from "@/db/schema"
import { eq, desc, asc, and, isNotNull, sql, inArray, or } from "drizzle-orm"
import type { MakerProfile, DbTool, DbProduct } from "@/types/entities"
import { launchedByNow } from "@/lib/catalog/visibility"
import { isMakerIndexable } from "@/utils/indexing"

export const generateUniqueUsername = async (
  name?: string | null,
  email?: string | null
): Promise<string> => {
  const seed =
    (name || email?.split("@")[0] || "maker")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 15) || "maker"

  let candidate = seed
  let attempts = 0

  while (attempts < 20) {
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(sql`lower(${users.username})`, candidate.toLowerCase()))
      .limit(1)

    if (!existing) {
      return candidate
    }

    attempts++
    const randomSuffix = Math.floor(100 + Math.random() * 900)
    candidate = `${seed}${randomSuffix}`
  }

  return `${seed}_${Date.now().toString(36).slice(-4)}`
}

export const getMakerProfile = cache(
  async (username: string): Promise<MakerProfile | null> => {
    const cleanUsername = decodeURIComponent(username)
      .replace(/^@/, "")
      .trim()
      .toLowerCase()

    if (
      !cleanUsername ||
      cleanUsername === "null" ||
      cleanUsername === "undefined"
    ) {
      return null
    }

    const [user] = await db
      .select()
      .from(users)
      .where(eq(sql`lower(${users.username})`, cleanUsername))
      .limit(1)

    if (!user) return null

    const [faqs, userTools, userProducts] = await Promise.all([
      db
        .select({
          id: makerFaqs.id,
          question: makerFaqs.question,
          answer: makerFaqs.answer,
          sortOrder: makerFaqs.sortOrder,
        })
        .from(makerFaqs)
        .where(eq(makerFaqs.userId, user.id))
        .orderBy(asc(makerFaqs.sortOrder), asc(makerFaqs.createdAt)),

      db
        .select({
          id: tools.id,
          slug: tools.slug,
          name: tools.name,
          tagline: tools.tagline,
          tags: tools.tags,
          platforms: tools.platforms,
          upvotesCount: tools.upvotesCount,
          buildsCount: tools.buildsCount,
          commentsCount: tools.commentsCount,
          viewsCount: tools.viewsCount,
          pricing: tools.pricing,
          tier: tools.tier,
          logoUrl: tools.logoUrl,
          websiteUrl: tools.websiteUrl,
          images: tools.images,
          demoVideoUrl: tools.demoVideoUrl,
          useCases: tools.useCases,
          categoryId: tools.categoryId,
          category: categories.name,
          categorySlug: categories.slug,
          submitterId: tools.submitterId,
          submitterName: users.name,
          submitterUsername: users.username,
          submitterCountry: users.country,
          submitterAvatarUrl: users.avatarUrl,
          createdAt: tools.createdAt,
          updatedAt: tools.updatedAt,
        })
        .from(tools)
        .leftJoin(categories, eq(tools.categoryId, categories.id))
        .leftJoin(users, eq(tools.submitterId, users.id))
        .where(
          and(
            eq(tools.submitterId, user.id),
            eq(tools.status, "approved"),
            launchedByNow(tools),
            eq(tools.isDeleted, false)
          )
        )
        .orderBy(desc(tools.upvotesCount)),

      db
        .select({
          id: products.id,
          slug: products.slug,
          name: products.name,
          tagline: products.tagline,
          tags: products.tags,
          platforms: products.platforms,
          likesCount: products.likesCount,
          commentsCount: products.commentsCount,
          viewsCount: products.viewsCount,
          pricing: products.pricing,
          tier: products.tier,
          logoUrl: products.logoUrl,
          websiteUrl: products.websiteUrl,
          images: products.images,
          demoVideoUrl: products.demoVideoUrl,
          useCases: products.useCases,
          categoryId: products.categoryId,
          category: categories.name,
          categorySlug: categories.slug,
          submitterId: products.submitterId,
          submitterName: users.name,
          submitterUsername: users.username,
          submitterCountry: users.country,
          submitterAvatarUrl: users.avatarUrl,
          createdAt: products.createdAt,
          updatedAt: products.updatedAt,
        })
        .from(products)
        .leftJoin(categories, eq(products.categoryId, categories.id))
        .leftJoin(users, eq(products.submitterId, users.id))
        .where(
          and(
            eq(products.submitterId, user.id),
            eq(products.status, "approved"),
            launchedByNow(products),
            eq(products.isDeleted, false)
          )
        )
        .orderBy(desc(products.likesCount)),
    ])

    return {
      id: user.id,
      name: user.name,
      username: user.username ?? username,
      avatarUrl: user.avatarUrl ?? user.image,
      image: user.image,
      bio: user.bio,
      description: user.description,
      country: user.country,
      state: user.state,
      websiteUrl: user.websiteUrl,
      twitterUrl: user.twitterUrl,
      githubUrl: user.githubUrl,
      linkedinUrl: user.linkedinUrl,
      createdAt: user.createdAt,
      faqs,
      tools: userTools as unknown as DbTool[],
      products: userProducts as unknown as DbProduct[],
      toolsCount: userTools.length,
      productsCount: userProducts.length,
    }
  }
)

export const getUsernameById = async (
  userId: string
): Promise<string | null> => {
  const [user] = await db
    .select({ username: users.username })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)
  return user?.username ?? null
}

export const getCurrentUserProfile = async (userId: string) => {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)

  if (!user) return null

  const faqs = await db
    .select({
      id: makerFaqs.id,
      question: makerFaqs.question,
      answer: makerFaqs.answer,
      sortOrder: makerFaqs.sortOrder,
    })
    .from(makerFaqs)
    .where(eq(makerFaqs.userId, user.id))
    .orderBy(asc(makerFaqs.sortOrder), asc(makerFaqs.createdAt))

  return {
    ...user,
    faqs,
  }
}

// Select-list subqueries render bare column names, so the outer users.id must be qualified by hand.
const outerUserId = sql`${users}.${sql.identifier(users.id.name)}`

export const getActiveMakersForSitemap = async (limit = 5000) => {
  const rows = await db
    .select({
      username: users.username,
      bio: users.bio,
      updatedAt: users.updatedAt,
      createdAt: users.createdAt,
      // Counts only launches that are already live, the same way the profile page does, so a maker
      // whose only listing is scheduled for a future week is not listed while the page is noindex.
      listingsCount: sql<number>`(
        (SELECT count(*) FROM ${tools} WHERE ${tools.submitterId} = ${outerUserId} AND ${tools.status} = 'approved' AND ${tools.isDeleted} = false AND ${launchedByNow(tools)})
        + (SELECT count(*) FROM ${products} WHERE ${products.submitterId} = ${outerUserId} AND ${products.status} = 'approved' AND ${products.isDeleted} = false AND ${launchedByNow(products)})
      )::int`,
    })
    .from(users)
    .where(isNotNull(users.username))
    .limit(limit)

  return rows.filter(isMakerIndexable)
}

export const getAllMakers = getActiveMakersForSitemap

export interface MakerDirectoryItem {
  id: string
  name: string
  username: string | null
  avatarUrl: string | null
  image: string | null
  bio: string | null
  description: string | null
  country: string | null
  state: string | null
  websiteUrl: string | null
  twitterUrl: string | null
  githubUrl: string | null
  linkedinUrl: string | null
  createdAt: Date
  toolsCount: number
  productsCount: number
}

// The makers directory lists only people with at least one live launch: a maker with nothing
// live yet would be a card leading to an empty, noindex profile.
const hasLiveListing = or(
  sql`EXISTS (SELECT 1 FROM ${tools} WHERE ${tools.submitterId} = ${users.id} AND ${tools.status} = 'approved' AND ${tools.isDeleted} = false AND ${launchedByNow(tools)})`,
  sql`EXISTS (SELECT 1 FROM ${products} WHERE ${products.submitterId} = ${users.id} AND ${products.status} = 'approved' AND ${products.isDeleted} = false AND ${launchedByNow(products)})`
)

export const getMakersCount = async (): Promise<number> => {
  try {
    const [result] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(and(isNotNull(users.username), hasLiveListing))
    return Number(result?.count ?? 0)
  } catch {
    return 0
  }
}

export const getMakersDirectory = async (
  limit = 48,
  page = 1
): Promise<MakerDirectoryItem[]> => {
  const safePage = Math.max(1, page)
  const safeLimit = Math.max(1, limit)
  const offset = (safePage - 1) * safeLimit

  const makers = await db
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      avatarUrl: users.avatarUrl,
      image: users.image,
      bio: users.bio,
      description: users.description,
      country: users.country,
      state: users.state,
      websiteUrl: users.websiteUrl,
      twitterUrl: users.twitterUrl,
      githubUrl: users.githubUrl,
      linkedinUrl: users.linkedinUrl,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(
      and(
        isNotNull(users.username),
        hasLiveListing
      )
    )
    .orderBy(desc(users.createdAt))
    .limit(safeLimit)
    .offset(offset)

  const makerIds = makers.map((m) => m.id)
  if (makerIds.length === 0) return []

  const [toolCounts, productCounts] = await Promise.all([
    db
      .select({
        submitterId: tools.submitterId,
        count: sql<number>`count(*)::int`,
      })
      .from(tools)
      .where(
        and(
          eq(tools.status, "approved"),
          launchedByNow(tools),
          eq(tools.isDeleted, false),
          inArray(tools.submitterId, makerIds)
        )
      )
      .groupBy(tools.submitterId),
    db
      .select({
        submitterId: products.submitterId,
        count: sql<number>`count(*)::int`,
      })
      .from(products)
      .where(
        and(
          eq(products.status, "approved"),
          launchedByNow(products),
          eq(products.isDeleted, false),
          inArray(products.submitterId, makerIds)
        )
      )
      .groupBy(products.submitterId),
  ])

  const toolCountMap = new Map<string, number>(
    toolCounts
      .filter((tc) => tc.submitterId !== null)
      .map((tc) => [tc.submitterId!, Number(tc.count)])
  )
  const productCountMap = new Map<string, number>(
    productCounts
      .filter((pc) => pc.submitterId !== null)
      .map((pc) => [pc.submitterId!, Number(pc.count)])
  )

  return makers.map((maker) => ({
    ...maker,
    avatarUrl: maker.avatarUrl ?? maker.image,
    toolsCount: toolCountMap.get(maker.id) ?? 0,
    productsCount: productCountMap.get(maker.id) ?? 0,
  }))
}

export const getUserContact = async (userId: string) => {
  const [user] = await db
    .select({ email: users.email, username: users.username, name: users.name })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)
  return user ?? null
}
