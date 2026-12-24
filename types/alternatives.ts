import type { Pricing } from "@/constants/plans"
import type { FaqItem } from "@/constants/faqs"

export type AlternativeLicense =
  "Open Source" | "Source Available" | "Commercial"

// Facts shared by a curated tool and each of its alternatives.
export interface ToolFacts {
  websiteUrl: string
  bestFor: string
  license: AlternativeLicense
  pricing: Pricing
  platforms: string
}

export interface CuratedAlternative extends ToolFacts {
  name: string
  // Set when the alternative is also listed on LaunchNests, so its catalog card is shown instead.
  toolSlug?: string
  tags: string[]
}

export interface CuratedTableColumn {
  label: string
  minWidthClass?: string
}

export interface CuratedPricingRow {
  name: string
  cells: readonly string[]
  isCurrent?: boolean
}

export interface CuratedPricingTable {
  title: string
  checkedLabel: string
  columns: readonly CuratedTableColumn[]
  rows: readonly CuratedPricingRow[]
}

export interface CuratedCompetitorVerdicts {
  heading: string
  subtitle?: string
  items: readonly { name: string; verdict: string }[]
}

export interface CuratedQuickPickLink {
  label: string
  href: string
}

export interface CuratedQuickPick {
  label: string
  lines: readonly string[]
  links?: readonly CuratedQuickPickLink[]
}

export interface CuratedClosingCta {
  heading: string
  description?: string
  buttonLabel: string
  href: string
}

export interface AlternativeRelatedNote {
  heading: string
  body: string
  links: ReadonlyArray<{ label: string; href: string }>
}

export interface AlternativeTableCallout {
  label: string
  summary: string
  linkLabel: string
  href: string
}

export interface CuratedAlternatives {
  toolSlug: string
  toolName: string
  // The name people search with, when it differs from the product name ("OpenAI" for the OpenAI API).
  searchName?: string
  metaTitle?: string
  metaDescription?: string
  profile: ToolFacts
  intro: string
  quickPick?: CuratedQuickPick
  pricingTable?: CuratedPricingTable
  competitorVerdicts?: CuratedCompetitorVerdicts
  closingCta?: CuratedClosingCta
  stickWith: string[]
  switchWhen: string[]
  factsCheckedOn: string
  alternatives: CuratedAlternative[]
  tableComparisonCallout?: AlternativeTableCallout
  extraFaqs?: readonly FaqItem[]
  relatedNote?: AlternativeRelatedNote
}

export interface ToolComparisonExtraRow {
  label: string
  toolValue: string
  alternativeValue: string
}

export interface ToolComparisonAlternativeItem {
  name: string
  summary: string
  docsUrl: string
  docsLabel: string
  internalCompareSlug?: string
  internalCompareLabel?: string
}

export interface ToolComparisonAlternativesSection {
  heading: string
  subtitle?: string
  items: readonly ToolComparisonAlternativeItem[]
  // The full list, when the tools here are only a few of the options.
  moreLink?: { label: string; href: string }
}

export interface ToolComparisonPricingSection {
  heading: string
  subtitle?: string
  checkedLabel: string
  columns: readonly string[]
  rows: readonly (readonly string[])[]
}

// A hand-written head-to-head between a curated tool and one of its alternatives.
export interface ToolPairNote {
  verdict: string
  metaTitle?: string
  metaDescription?: string
  factsCheckedOn?: string
  chooseTool: string[]
  chooseAlternative: string[]
  extraRows?: readonly ToolComparisonExtraRow[]
  alternativesSection?: ToolComparisonAlternativesSection
  pricingSection?: ToolComparisonPricingSection
}

// Keyed by the alternative's comparison slug (see `getAlternativeSlug`).
export type ToolPairNotes = Readonly<Record<string, ToolPairNote>>
