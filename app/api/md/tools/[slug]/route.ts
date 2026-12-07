import { NextResponse } from "next/server"
import { getRelatedTools } from "@/db/queries/tools/get"
import { getToolFaqs } from "@/db/queries/faqs/get-faqs"
import { getProductsBuiltWithTool, resolveTool } from "@/lib/tools/resolve-tool"
import {
  generateToolMarkdown,
  createMarkdownResponse,
} from "@/lib/seo/markdown-twins"
import { SITE_CONFIG } from "@/constants/site"
import { AI_SURFACE_CACHE_CONTROL } from "@/constants/cache"
import { TOOL_FAQ_OVERRIDES } from "@/constants/seo"
import { hasLaunched } from "@/lib/catalog/visibility"

export const revalidate = 86400

export const GET = async (
  _request: Request,
  props: { params: Promise<{ slug: string }> }
) => {
  const { slug } = await props.params
  const tool = await resolveTool(slug)

  if (!tool) {
    return new NextResponse(
      `# 404 Not Found\n\nDeveloper tool "${slug}" does not exist on ${SITE_CONFIG.name}.`,
      {
        status: 404,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "X-Robots-Tag": "noindex, nofollow",
        },
      }
    )
  }

  const [customFaqs, builtWithProducts, relatedTools] = await Promise.all([
    getToolFaqs(tool.id),
    getProductsBuiltWithTool(tool.slug, tool.name, 10),
    getRelatedTools(tool.categoryId, tool.id, 4),
  ])

  const overrideFaqs = TOOL_FAQ_OVERRIDES[tool.slug] ?? []
  const seenQuestions = new Set(
    customFaqs.map((f) => f.question.trim().toLowerCase())
  )
  const mergedFaqs = [
    ...customFaqs,
    ...overrideFaqs.filter(
      (f) => !seenQuestions.has(f.question.trim().toLowerCase())
    ),
  ]

  const markdown = generateToolMarkdown(
    {
      ...tool,
      faqs: mergedFaqs.length > 0 ? mergedFaqs : null,
      builtWithProducts: builtWithProducts.map((p) => ({
        name: p.name,
        slug: p.slug,
        tagline: p.tagline,
      })),
      relatedTools: relatedTools.map((t) => ({
        name: t.name,
        slug: t.slug,
        tagline: t.tagline,
        pricing: t.pricing,
      })),
    },
    builtWithProducts.length
  )
  return createMarkdownResponse(
    markdown,
    `${SITE_CONFIG.url}/tools/${tool.slug}`,
    hasLaunched(tool) ? undefined : AI_SURFACE_CACHE_CONTROL
  )
}
