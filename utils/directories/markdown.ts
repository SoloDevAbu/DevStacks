import {
  DIRECTORY_CHECK_OUTCOME_META,
  DIRECTORY_COPY,
  DIRECTORY_FACTS_CHECKED_ON,
  DIRECTORY_KIND_LABELS,
} from "@/constants/directories"
import { LAUNCH_DIRECTORIES } from "@/constants/launch-directories"
import { ROUTES } from "@/constants/routes"
import type { DirectoryCheck, LaunchDirectory } from "@/types/directory"
import type { DecemberFreeSlotCallout } from "@/lib/launches/uneed-status"
import { formatFactsCheckedOn } from "@/utils/alternatives"
import { formatDirectoryPricesCheckedLabel } from "@/utils/directories/summary"
import { buildDirectoryReviewTitle } from "@/utils/seo"
import { toAbsoluteUrl } from "@/utils/urls"

const describeCheck = (check: DirectoryCheck | undefined) =>
  check
    ? `${DIRECTORY_CHECK_OUTCOME_META[check.outcome].label} (checked ${check.checkedAt.toISOString().slice(0, 10)}): ${DIRECTORY_CHECK_OUTCOME_META[check.outcome].description}`
    : "Not checked yet."

const factLine = (label: string, value: string | null | undefined) =>
  value ? [`- **${label}:** ${value}`] : []

export const buildDirectoryMarkdown = (
  directory: LaunchDirectory,
  latestCheck: DirectoryCheck | undefined,
  callout?: DecemberFreeSlotCallout | null
) =>
  [
    `# ${buildDirectoryReviewTitle(directory.name)}`,
    "",
    `> ${directory.summary}`,
    ...(callout
      ? [
          "",
          `> **Note:** ${callout.lead} ${callout.availability} ([Check /upcoming](${toAbsoluteUrl(ROUTES.UPCOMING)}) | [Reserve a free slot](${toAbsoluteUrl(ROUTES.SUBMIT)}))`,
        ]
      : []),
    "",
    `Canonical page: ${toAbsoluteUrl(ROUTES.DIRECTORY(directory.slug))}`,
    `Facts checked on ${formatFactsCheckedOn(directory.factsCheckedOn ?? DIRECTORY_FACTS_CHECKED_ON)}.`,
    "",
    "## Facts",
    "",
    ...factLine("Type", DIRECTORY_KIND_LABELS[directory.kind]),
    ...factLine("Website", directory.url),
    ...factLine("Free option", directory.freeOption),
    ...factLine("Paid options", directory.paidOptions),
    ...factLine("Stated link policy", directory.statedLinkPolicy),
    ...factLine("Review time", directory.reviewTime),
    "",
    "## Measured link check",
    "",
    directory.sample
      ? describeCheck(latestCheck)
      : `${DIRECTORY_COPY.NOT_MEASURED}.`,
    ...(directory.sample
      ? [
          "",
          `- Sample listing: ${directory.sample.listingUrl}`,
          `- Product linked: ${directory.sample.targetUrl}`,
        ]
      : directory.unmeasuredReason
        ? ["", directory.unmeasuredReason]
        : []),
    "",
    "## Sources",
    "",
    ...directory.sources.map(({ label, url }) => `- [${label}](${url})`),
    ...(directory.comparisonPath
      ? [
          "",
          `Full comparison with LaunchNests: ${toAbsoluteUrl(directory.comparisonPath)}`,
        ]
      : []),
    "",
  ].join("\n")

export const buildDirectoriesHubMarkdown = (
  latestChecks: Map<string, DirectoryCheck>
) =>
  [
    "# Launch Directory Database",
    "",
    "> Prices, review times, stated link policies and a weekly machine check of the link each launch directory gives a real listing.",
    "",
    `Canonical page: ${toAbsoluteUrl(ROUTES.DIRECTORIES)}`,
    formatDirectoryPricesCheckedLabel(LAUNCH_DIRECTORIES),
    "",
    "| Directory | Type | Free option | Paid options | Latest link check |",
    "|---|---|---|---|---|",
    ...LAUNCH_DIRECTORIES.map((directory) => {
      const check = latestChecks.get(directory.slug)
      const cells = [
        `[${directory.name}](${toAbsoluteUrl(ROUTES.DIRECTORY(directory.slug))})`,
        DIRECTORY_KIND_LABELS[directory.kind],
        directory.freeOption ?? DIRECTORY_COPY.NOT_STATED,
        directory.paidOptions ?? DIRECTORY_COPY.NOT_STATED,
        check ? DIRECTORY_CHECK_OUTCOME_META[check.outcome].label : "Not checked",
      ]
      return `| ${cells.map((cell) => cell.replace(/\|/g, "/")).join(" | ")} |`
    }),
    "",
    `Link check report: ${toAbsoluteUrl(ROUTES.DIRECTORIES_LINK_CHECK_REPORT)}`,
    "",
  ].join("\n")

export const buildFilteredDirectoriesMarkdown = ({
  title,
  description,
  path,
  directories,
  latestChecks,
  includeFreeCondition = false,
}: {
  title: string
  description: string
  path: string
  directories: readonly LaunchDirectory[]
  latestChecks: ReadonlyMap<string, DirectoryCheck>
  includeFreeCondition?: boolean
}) => {
  const latestDate = directories.reduce<Date | null>((latest, { slug }) => {
    const checkedAt = latestChecks.get(slug)?.checkedAt
    return checkedAt && (!latest || checkedAt > latest) ? checkedAt : latest
  }, null)

  const header = includeFreeCondition
    ? "| Directory | Type | Free condition | Free option | Paid options | Measured link |"
    : "| Directory | Type | Free option | Paid options | Measured link |"
  const divider = includeFreeCondition
    ? "|---|---|---|---|---|---|"
    : "|---|---|---|---|---|"

  const rows = directories.map((directory) => {
    const check = latestChecks.get(directory.slug)
    const cells = [
      `[${directory.name}](${toAbsoluteUrl(ROUTES.DIRECTORY(directory.slug))})`,
      DIRECTORY_KIND_LABELS[directory.kind],
      ...(includeFreeCondition
        ? [directory.freeDofollowNote ?? directory.statedLinkPolicy ?? "Free"]
        : []),
      directory.freeOption ?? DIRECTORY_COPY.NOT_STATED,
      directory.paidOptions ?? DIRECTORY_COPY.NOT_STATED,
      check ? DIRECTORY_CHECK_OUTCOME_META[check.outcome].label : "Not checked",
    ]
    return `| ${cells.map((cell) => cell.replace(/\|/g, "/")).join(" | ")} |`
  })

  return [
    `# ${title}`,
    "",
    `> ${description}`,
    "",
    `Canonical page: ${toAbsoluteUrl(path)}`,
    formatDirectoryPricesCheckedLabel(directories),
    ...(latestDate
      ? [`Links machine-checked: ${latestDate.toISOString().slice(0, 10)}`]
      : []),
    "",
    header,
    divider,
    ...rows,
    "",
    `Full link check report: ${toAbsoluteUrl(ROUTES.DIRECTORIES_LINK_CHECK_REPORT)}`,
    `Full directory database: ${toAbsoluteUrl(ROUTES.DIRECTORIES)}`,
    "",
  ].join("\n")
}
