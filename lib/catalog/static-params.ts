import { getProductSlugsForStatic } from "@/db/queries/products/list"
import { getToolSlugsForStatic } from "@/db/queries/tools/list"
import {
  getProductCategories,
  getToolCategories,
  type DbCategoryItem,
} from "@/db/queries/categories/list"
import { getActiveMakersForSitemap } from "@/db/queries/users/get-profile"
import { listPublishedBlogs } from "@/db/queries/blogs"
import { STATIC_PARAMS_LIMIT } from "@/constants/cache"
import {
  isAlternativesIndexable,
  isBuiltWithIndexable,
  isCategoryIndexable,
} from "@/utils/indexing"
import { getBuiltWithCountsBySlug } from "@/lib/tools/resolve-tool"

// Pages listed here are rendered during the build and uploaded to the cache, so the Worker serves
// them without rendering. A database that cannot be reached during the build yields no params, and
// the pages then render on first visit instead of failing the build.
const safely = async <T>(load: () => Promise<T[]>): Promise<T[]> => {
  try {
    return await load()
  } catch {
    return []
  }
}

const toSlugParams = (items: ReadonlyArray<{ slug: string }>) =>
  items.map(({ slug }) => ({ slug }))

export const filterToolsWithAlternatives = <T extends { slug: string }>(
  tools: readonly T[]
): T[] => tools.filter(({ slug }) => isAlternativesIndexable(slug))

export const getProductStaticParams = () =>
  safely(async () =>
    toSlugParams(
      await getProductSlugsForStatic(STATIC_PARAMS_LIMIT, {
        includeScheduled: true,
      })
    )
  )

export const getToolStaticParams = () =>
  safely(async () =>
    toSlugParams(
      await getToolSlugsForStatic(STATIC_PARAMS_LIMIT, {
        includeScheduled: true,
      })
    )
  )

// tools.builds_count only ever increments, so it still counts rejected and unlaunched products.
// The live count is what the page itself uses to decide noindex.
export const filterBuiltWithIndexable = <T extends { slug: string }>(
  tools: readonly T[],
  builtWithCounts: ReadonlyMap<string, number>
): T[] =>
  tools.filter(({ slug }) =>
    isBuiltWithIndexable(builtWithCounts.get(slug) ?? 0)
  )

export const getBuiltWithStaticParams = () =>
  safely(async () => {
    const [allTools, builtWithCounts] = await Promise.all([
      getToolSlugsForStatic(STATIC_PARAMS_LIMIT),
      getBuiltWithCountsBySlug(),
    ])
    return toSlugParams(filterBuiltWithIndexable(allTools, builtWithCounts))
  })

export const getAlternativesStaticParams = () =>
  safely(async () =>
    toSlugParams(
      filterToolsWithAlternatives(
        await getToolSlugsForStatic(STATIC_PARAMS_LIMIT)
      )
    )
  )

const toIndexableCategoryParams = (categories: readonly DbCategoryItem[]) =>
  toSlugParams(categories.filter(({ count }) => isCategoryIndexable(count)))

export const getProductCategoryStaticParams = () =>
  safely(async () => toIndexableCategoryParams(await getProductCategories()))

export const getToolCategoryStaticParams = () =>
  safely(async () => toIndexableCategoryParams(await getToolCategories()))

export const getBlogStaticParams = () =>
  safely(async () => {
    const { items } = await listPublishedBlogs({ limit: STATIC_PARAMS_LIMIT })
    return items.map(({ blog }) => ({ slug: blog.slug }))
  })

export const getMakerStaticParams = () =>
  safely(async () =>
    (await getActiveMakersForSitemap(STATIC_PARAMS_LIMIT)).flatMap(
      ({ username }) =>
        username && username !== "null" && username !== "undefined"
          ? [{ username }]
          : []
    )
  )
