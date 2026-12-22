import { cache } from "react"
import { getProductsBuiltWithTool, resolveLaunchedTool } from "@/lib/tools/resolve-tool"
import { INDEX_THRESHOLDS } from "@/constants/indexing"
import { isBuiltWithIndexable } from "@/utils/indexing"
import { getRelatedTools } from "@/db/queries/tools/get"
import { getCuratedAlternatives } from "@/constants/alternatives"
import { ALTERNATIVES_SIBLINGS_LIMIT } from "@/constants/rankings"
import {
  buildAlternativeEntries,
  getRelatedAlternatives,
  toAlternativeRow,
} from "@/utils/alternatives"

// Metadata and the page both need this, so it is loaded once per request.
export const getAlternativesPageData = cache(async (slug: string) => {
  const tool = await resolveLaunchedTool(slug)
  if (!tool) return null

  const curated = getCuratedAlternatives(tool.slug)
  const [siblings, builtWithProducts] = await Promise.all([
    getRelatedTools(tool.categoryId, tool.id, ALTERNATIVES_SIBLINGS_LIMIT, {
      byVotes: true,
    }),
    getProductsBuiltWithTool(
      tool.slug,
      tool.name,
      INDEX_THRESHOLDS.BUILT_WITH_MIN_PRODUCTS
    ),
  ])
  const entries = buildAlternativeEntries(
    curated?.alternatives ?? null,
    siblings
  )

  return {
    tool,
    curated,
    entries,
    rows: entries.map(toAlternativeRow),
    hasBuiltWithPage: isBuiltWithIndexable(builtWithProducts.length),
    relatedAlternatives: curated
      ? getRelatedAlternatives(
          tool.slug,
          siblings.map(({ slug }) => slug)
        )
      : [],
  }
})
