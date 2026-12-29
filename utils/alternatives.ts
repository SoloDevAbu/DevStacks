import { ROUTES } from "@/constants/routes"
import { PRICING, type Pricing } from "@/constants/plans"
import { META_DESCRIPTION_MAX_CHARS, SERP_TITLE_MAX_CHARS } from "@/utils/seo"
import { toAbsoluteUrl } from "@/utils/urls"
import { listNames } from "@/utils/text"
import { slugify } from "@/utils/slug"
import type { FaqItem } from "@/constants/faqs"
import {
  CURATED_ALTERNATIVES,
  CURATED_ALTERNATIVES_SLUGS,
} from "@/constants/alternatives"
import type {
  CuratedAlternative,
  CuratedAlternatives,
} from "@/types/alternatives"
import type { DbTool } from "@/types/entities"

export type AlternativeEntry =
  | { kind: "catalog"; tool: DbTool; curated: CuratedAlternative | null }
  | { kind: "external"; curated: CuratedAlternative }

export interface AlternativeRow {
  key: string
  toolSlug: string
  name: string
  href: string
  isExternal: boolean
  isOpenSource: boolean
  licenseLabel: string
  pricing: Pricing
  buildsCount: number | null
  upvotesCount: number | null
  platforms: string
  description: string
}

const OPEN_SOURCE_LABEL = "Open Source"
const COMMERCIAL_LABEL = "Commercial"
const DEFAULT_PLATFORMS = "Web / Cloud"

export const isToolOpenSource = (tool: {
  pricing?: string | null
  tags?: string[]
}): boolean =>
  tool.pricing === PRICING.OPEN_SOURCE ||
  Boolean(
    tool.tags?.some((tag) => {
      const normalized = tag.toLowerCase()
      return (
        normalized.includes("open source") || normalized.includes("open-source")
      )
    })
  )

const fromCurated = (curated: CuratedAlternative) => ({
  isOpenSource: curated.license === OPEN_SOURCE_LABEL,
  licenseLabel: curated.license,
  pricing: curated.pricing,
  platforms: curated.platforms,
  description: curated.bestFor,
})

export const getToolFacts = (tool: DbTool) => {
  const isOpenSource = isToolOpenSource(tool)
  return {
    isOpenSource,
    licenseLabel: isOpenSource ? OPEN_SOURCE_LABEL : COMMERCIAL_LABEL,
    pricing: (tool.pricing ?? PRICING.FREE) as Pricing,
    platforms: (tool.platforms ?? []).join(", ") || DEFAULT_PLATFORMS,
    description: tool.tagline ?? "",
  }
}

// Curated facts win over catalog fields, which makers enter themselves.
export const toAlternativeRow = (entry: AlternativeEntry): AlternativeRow =>
  entry.kind === "catalog"
    ? {
        key: entry.tool.id,
        toolSlug: entry.tool.slug,
        name: entry.tool.name,
        href: ROUTES.TOOL(entry.tool.slug),
        isExternal: false,
        buildsCount: entry.tool.buildsCount ?? 0,
        upvotesCount: entry.tool.upvotesCount ?? 0,
        ...(entry.curated
          ? fromCurated(entry.curated)
          : getToolFacts(entry.tool)),
      }
    : {
        key: entry.curated.websiteUrl,
        toolSlug: getAlternativeSlug(entry.curated),
        name: entry.curated.name,
        href: entry.curated.websiteUrl,
        isExternal: true,
        buildsCount: null,
        upvotesCount: null,
        ...fromCurated(entry.curated),
      }

export const toAbsoluteRowUrl = (row: AlternativeRow) =>
  row.isExternal ? row.href : toAbsoluteUrl(row.href)

// Matches curated entries to catalog listings, so a listed alternative keeps its catalog card.
export const buildAlternativeEntries = (
  curatedAlternatives: readonly CuratedAlternative[] | null,
  siblings: readonly DbTool[]
): AlternativeEntry[] => {
  if (!curatedAlternatives) {
    return siblings.map((tool) => ({ kind: "catalog", tool, curated: null }))
  }
  const siblingsBySlug = new Map(siblings.map((tool) => [tool.slug, tool]))
  return curatedAlternatives.map((curated) => {
    const tool = curated.toolSlug
      ? siblingsBySlug.get(curated.toolSlug)
      : undefined
    return tool
      ? { kind: "catalog", tool, curated }
      : { kind: "external", curated }
  })
}

export const shortAlternativeName = (name: string) =>
  name.replace(/\s*\(.*\)\s*$/, "")

export const getAlternativeSlug = (alternative: CuratedAlternative) =>
  alternative.toolSlug ?? slugify(shortAlternativeName(alternative.name))

// Names as many alternatives as fit in a search result title, e.g.
// "8 Docker Alternatives (2026): Podman, OrbStack, Colima".
export const buildAlternativesTitle = (
  toolName: string,
  rows: readonly AlternativeRow[],
  year: number
): string => {
  const base = `${rows.length} ${toolName} Alternatives (${year})`
  const names: string[] = []
  for (const row of rows) {
    const candidate = [...names, shortAlternativeName(row.name)]
    if (`${base}: ${candidate.join(", ")}`.length <= SERP_TITLE_MAX_CHARS) {
      names.push(shortAlternativeName(row.name))
    }
  }
  return names.length > 0 ? `${base}: ${names.join(", ")}` : base
}

const isFreeRow = (row: AlternativeRow) =>
  row.isOpenSource ||
  row.pricing === PRICING.FREE ||
  row.pricing === PRICING.OPEN_SOURCE

const DESCRIPTION_LISTED_NAMES = 4

const describeNames = (names: readonly string[]) => {
  const extra = names.length - DESCRIPTION_LISTED_NAMES
  return extra > 0
    ? `${names.slice(0, DESCRIPTION_LISTED_NAMES).join(", ")} and ${extra} more`
    : listNames(names)
}

const describeFreeCount = (freeCount: number, total: number) => {
  if (freeCount === 0) return null
  return freeCount === total
    ? `All ${total} are free or open source.`
    : `${freeCount} of ${total} are free or open source.`
}

// Answer-first snippet for "alternatives to X" searches: the names, then how many cost nothing.
// Trailing sentences are dropped rather than cut, so the snippet never ends mid-sentence.
export const buildAlternativesMetaDescription = (
  subject: string,
  rows: readonly AlternativeRow[],
  year: number
) => {
  const names = rows.map(({ name }) => shortAlternativeName(name))
  const [lead, ...rest] = [
    `The best alternatives to ${subject} in ${year}: ${describeNames(names)}.`,
    describeFreeCount(rows.filter(isFreeRow).length, rows.length),
    "Compared on license, pricing and when to switch.",
  ].filter((sentence): sentence is string => Boolean(sentence))
  return rest.reduce(
    (text, sentence) =>
      `${text} ${sentence}`.length <= META_DESCRIPTION_MAX_CHARS
        ? `${text} ${sentence}`
        : text,
    lead
  )
}

export const getAlternativesSubject = (
  toolName: string,
  curated: Pick<CuratedAlternatives, "searchName"> | null | undefined
) => curated?.searchName ?? toolName

const RELATED_ALTERNATIVES_LIMIT = 8

export interface RelatedAlternativesLink {
  slug: string
  subject: string
}

// Same-category lists first, then the next lists in registry order, so every curated page
// receives links from several others instead of only from the hub.
export const getRelatedAlternatives = (
  toolSlug: string,
  siblingSlugs: readonly string[]
): RelatedAlternativesLink[] => {
  const start = CURATED_ALTERNATIVES_SLUGS.indexOf(toolSlug) + 1
  const rotated = [
    ...CURATED_ALTERNATIVES_SLUGS.slice(start),
    ...CURATED_ALTERNATIVES_SLUGS.slice(0, start),
  ]
  const ordered = new Set([
    ...siblingSlugs.filter((slug) => Object.hasOwn(CURATED_ALTERNATIVES, slug)),
    ...rotated,
  ])
  ordered.delete(toolSlug)

  return [...ordered].slice(0, RELATED_ALTERNATIVES_LIMIT).map((slug) => {
    const curated = CURATED_ALTERNATIVES[slug]
    return { slug, subject: getAlternativesSubject(curated.toolName, curated) }
  })
}

const TOP_PICKS_IN_ANSWER = 3

const isOpenSourceAlternative = ({ license }: CuratedAlternative) =>
  license === OPEN_SOURCE_LABEL

const hasFreeTier = ({ pricing }: CuratedAlternative) =>
  pricing === PRICING.FREE || pricing === PRICING.FREEMIUM

const pluralVerb = (count: number, singular: string, plural: string) =>
  count === 1 ? singular : plural

const freeAlternativesAnswer = (
  alternatives: readonly CuratedAlternative[]
): string | null => {
  const openSource = alternatives.filter(isOpenSourceAlternative)
  const freeTier = alternatives.filter(
    (alternative) =>
      !isOpenSourceAlternative(alternative) && hasFreeTier(alternative)
  )
  const sentences = [
    openSource.length > 0 &&
      `${listNames(openSource.map(({ name }) => name))} ${pluralVerb(openSource.length, "is", "are")} open source.`,
    freeTier.length > 0 &&
      `${listNames(freeTier.map(({ name }) => name))} ${pluralVerb(freeTier.length, "has", "have")} a free tier.`,
  ].filter(Boolean)
  return sentences.length > 0 ? `Yes. ${sentences.join(" ")}` : null
}

// Answers the wordings people search besides "alternatives to X": "free X alternative",
// "open source X alternative" and whether to switch at all.
export const buildAlternativesFaqs = (
  curated: CuratedAlternatives
): FaqItem[] => {
  const subject = getAlternativesSubject(curated.toolName, curated)
  const topPicks = curated.alternatives.slice(0, TOP_PICKS_IN_ANSWER)
  const freeAnswer = freeAlternativesAnswer(curated.alternatives)
  const extraFaqs = curated.extraFaqs ?? []
  const hasCustomFreeFaq = extraFaqs.some(({ question }) =>
    question.toLowerCase().includes("free")
  )

  return [
    ...extraFaqs,
    {
      question: `What is the best alternative to ${subject}?`,
      answer: `The most common ${subject} alternatives are ${listNames(curated.alternatives.map(({ name }) => name))}. ${topPicks
        .map(({ name, bestFor }) => `${name}: ${bestFor}`)
        .join(" ")}`,
    },
    ...(freeAnswer && !hasCustomFreeFaq
      ? [
          {
            question: `Is there a free or open source alternative to ${subject}?`,
            answer: freeAnswer,
          },
        ]
      : []),
    {
      question: `When should you switch from ${subject}?`,
      answer: curated.switchWhen.join(" "),
    },
    {
      question: `When should you stick with ${subject}?`,
      answer: curated.stickWith.join(" "),
    },
  ]
}

export const formatFactsCheckedOn = (isoDate: string) =>
  new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  })
