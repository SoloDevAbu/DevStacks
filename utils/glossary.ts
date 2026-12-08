import { DIRECTORY_FACTS_CHECKED_ON } from "@/constants/directories"
import { GLOSSARY_HUB, getRelatedGlossaryTerms } from "@/constants/glossary"
import { LAUNCH_DIRECTORIES } from "@/constants/launch-directories"
import { ROUTES } from "@/constants/routes"
import { SITE_CONFIG } from "@/constants/site"
import type { GlossarySection, GlossaryTerm } from "@/types/glossary"
import { formatLongDate } from "@/utils/date"
import {
  type DirectoryCheckSummary,
  toPercent,
} from "@/utils/directories/summary"
import { fitTitleSuffix } from "@/utils/seo"
import { toAbsoluteUrl } from "@/utils/urls"

const TITLE_SUFFIXES = [
  " Definition & Why It Matters",
  " Meaning & Definition",
  " Definition",
]

export const buildGlossaryQuestion = (
  { term, article, plural }: GlossaryTerm,
  verbCase: "sentence" | "title" = "sentence"
) => {
  const verb = plural ? "are" : "is"
  const casedVerb =
    verbCase === "title" ? `${verb[0].toUpperCase()}${verb.slice(1)}` : verb
  return `What ${casedVerb} ${article ? `${article} ` : ""}${term}?`
}

export const buildGlossaryMetaTitle = (term: GlossaryTerm) =>
  term.metaTitle ??
  fitTitleSuffix(buildGlossaryQuestion(term, "title"), TITLE_SUFFIXES)

export const buildDofollowDirectorySection = (
  summary: DirectoryCheckSummary
): GlossarySection => {
  const measured = summary.dofollow + summary.nofollow
  const dofollowShare = toPercent(summary.dofollow, measured)
  const checkedDate = summary.lastCheckedAt
    ? formatLongDate(summary.lastCheckedAt.toISOString())
    : formatLongDate(DIRECTORY_FACTS_CHECKED_ON)

  const summaryLine =
    measured > 0
      ? `${summary.dofollow} of ${measured} measured directories (${dofollowShare}%) gave a real listing a dofollow link in our latest weekly check, ${summary.nofollow} were nofollow, and ${summary.unmeasured} could not be measured (checked ${checkedDate}).`
      : `LaunchNests tracks ${LAUNCH_DIRECTORIES.length} launch platforms and software directories and checks a real listing every week (policies read ${checkedDate}).`

  return {
    heading: "Which launch directories give a dofollow link",
    paragraphs: [
      summaryLine,
      "Several directories give free listings a nofollow link unless you keep their badge on your site or pay for an upgrade, so compare the measured result against each directory's stated policy.",
      "Browse the full weekly link-check report or open our filtered lists of verified dofollow and free dofollow directories.",
    ],
    links: [
      {
        label: "Directory link check report",
        href: ROUTES.DIRECTORIES_LINK_CHECK_REPORT,
      },
      {
        label: "Dofollow directories",
        href: ROUTES.DIRECTORIES_DOFOLLOW,
      },
      {
        label: "Free dofollow directories",
        href: ROUTES.DIRECTORIES_FREE_DOFOLLOW,
      },
    ],
  }
}

export const buildGlossaryTermMarkdown = (
  term: GlossaryTerm,
  extraSections: readonly GlossarySection[] = []
) => {
  const pageUrl = toAbsoluteUrl(ROUTES.GLOSSARY_TERM(term.slug))
  const related = getRelatedGlossaryTerms(term)
  const sections = [...(term.sections ?? []), ...extraSections]

  return [
    `# ${term.term}`,
    "",
    `> ${term.shortDefinition}`,
    ...(term.openingHtmlSnippet
      ? ["", "```html", term.openingHtmlSnippet, "```"]
      : []),
    ...(term.comparisonTable
      ? [
          "",
          `## ${term.comparisonTable.title} (${term.comparisonTable.checkedLabel})`,
          "",
          `| ${term.comparisonTable.columns.join(" | ")} |`,
          `|${term.comparisonTable.columns.map(() => "---").join("|")}|`,
          ...term.comparisonTable.rows.map((cells) => `| ${cells.join(" | ")} |`),
        ]
      : []),
    "",
    `Canonical page: ${pageUrl}`,
    ...(term.aliases.length > 0
      ? [`Also known as: ${term.aliases.join(", ")}`]
      : []),
    "",
    "## Definition",
    "",
    ...term.definition.flatMap((paragraph) => [paragraph, ""]),
    ...sections.flatMap((section) => [
      `## ${section.heading}`,
      "",
      ...section.paragraphs.flatMap((paragraph) => [paragraph, ""]),
      ...(section.codeBlocks ?? []).flatMap(({ label, code }) => [
        ...(label ? [`**${label}:**`, ""] : []),
        "```html",
        code,
        "```",
        "",
      ]),
      ...(section.links ?? []).map(
        ({ label, href }) => `- [${label}](${toAbsoluteUrl(href)})`
      ),
      ...(section.links && section.links.length > 0 ? [""] : []),
    ]),
    "## Why it matters",
    "",
    ...term.whyItMatters.map((point) => `- ${point}`),
    "",
    `## On ${SITE_CONFIG.name}`,
    "",
    term.onLaunchNests,
    "",
    "## Frequently asked questions",
    "",
    ...term.faqs.flatMap(({ question, answer }) => [
      `### ${question}`,
      "",
      answer,
      "",
    ]),
    "## Related",
    "",
    ...related.map(
      (item) =>
        `- [${item.term}](${toAbsoluteUrl(ROUTES.GLOSSARY_TERM(item.slug))})`
    ),
    ...term.relatedLinks.map(
      ({ label, href }) => `- [${label}](${toAbsoluteUrl(href)})`
    ),
    "",
    `Part of the ${GLOSSARY_HUB.title}: ${toAbsoluteUrl(ROUTES.GLOSSARY)}`,
    "",
  ].join("\n")
}
