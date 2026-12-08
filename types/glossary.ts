import type { FaqItem } from "@/constants/faqs"

export type GlossaryCategoryId = "launch" | "seo" | "ai-search" | "dev-tools"

export interface GlossaryCategory {
  id: GlossaryCategoryId
  label: string
  description: string
}

export interface GlossaryLink {
  label: string
  href: string
}

export interface GlossaryCodeBlock {
  label?: string
  code: string
}

export interface GlossaryComparisonTable {
  title: string
  checkedLabel: string
  columns: readonly string[]
  rows: readonly (readonly string[])[]
}

export interface GlossarySection {
  heading: string
  paragraphs: readonly string[]
  codeBlocks?: readonly GlossaryCodeBlock[]
  links?: readonly GlossaryLink[]
}

export interface GlossaryTerm {
  slug: string
  term: string
  // Grammar for the "What is …?" heading: "What is a backlink?", "What are AI Overviews?".
  article?: "a" | "an" | "the"
  plural?: true
  // Overrides the generated "What is …? Definition" title, e.g. to name the tools the page compares.
  metaTitle?: string
  metaDescription?: string
  openingHtmlSnippet?: string
  comparisonTable?: GlossaryComparisonTable
  aliases: readonly string[]
  category: GlossaryCategoryId
  shortDefinition: string
  definition: readonly string[]
  sections?: readonly GlossarySection[]
  whyItMatters: readonly string[]
  onLaunchNests: string
  relatedTerms: readonly string[]
  relatedLinks: readonly GlossaryLink[]
  faqs: readonly FaqItem[]
}
