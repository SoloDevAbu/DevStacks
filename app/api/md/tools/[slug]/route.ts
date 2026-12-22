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
import { hasLaunched } from "@/lib/catalog/visibility"
import { getCuratedAlternatives } from "@/constants/alternatives"
import { isAlternativesIndexable, isBuiltWithIndexable } from "@/utils/indexing"
import { isToolOpenSource } from "@/utils/alternatives"
import { buildToolQuickAnswer, mergeToolFaqs } from "@/utils/tools/derived-faqs"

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

  const alternativeNames = (
    getCuratedAlternatives(tool.slug)?.alternatives ?? relatedTools
  ).map(({ name }) => name)
  const hasAlternativesPage = isAlternativesIndexable(tool.slug)
  const quickAnswer = buildToolQuickAnswer({
    slug: tool.slug,
    name: tool.name,
    pricing: tool.pricing,
    alternativeNames,
    hasAlternativesPage,
  })
  const faqs = mergeToolFaqs({
    makerFaqs: customFaqs.map((f) => ({
      id: f.id,
      question: f.question,
      answer: f.answer,
    })),
    derivedInput: {
      name: tool.name,
      pricing: tool.pricing,
      isOpenSource: isToolOpenSource(tool),
      githubUrl: tool.githubUrl,
      slug: tool.slug,
      alternativeNames,
      hasAlternativesPage,
      builtWithNames: builtWithProducts.map(({ name }) => name),
      hasBuiltWithPage: isBuiltWithIndexable(builtWithProducts.length),
    },
  })

  const markdown = generateToolMarkdown(
    {
      ...tool,
      quickAnswer,
      faqs: faqs.length > 0 ? faqs : null,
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
