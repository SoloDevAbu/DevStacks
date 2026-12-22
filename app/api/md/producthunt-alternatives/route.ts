import { COMPARISON_BIAS_NOTE } from "@/constants/comparisons"
import {
  PRODUCT_HUNT_ALTERNATIVES_CHECKED_ON,
  PRODUCT_HUNT_ALTERNATIVES_COUNT,
  PRODUCT_HUNT_ALTERNATIVES_FAQS,
  PRODUCT_HUNT_ALTERNATIVES_TITLE,
  PRODUCT_HUNT_ALTERNATIVE_GROUPS,
  PRODUCT_HUNT_COMMUNITIES,
  resolveProductHuntAlternatives,
} from "@/constants/comparisons/roundup"
import {
  DIRECTORY_CHECK_OUTCOME_META,
  DIRECTORY_COPY,
} from "@/constants/directories"
import { ROUTES } from "@/constants/routes"
import { SITE_CONFIG } from "@/constants/site"
import { loadLatestDirectoryChecks } from "@/lib/directories/latest-checks"
import { createMarkdownResponse } from "@/lib/seo/markdown-twins"
import { formatLongDate } from "@/utils/date"
import { summarizeDirectoryChecks } from "@/utils/directories/summary"
import { toAbsoluteUrl } from "@/utils/urls"

export const revalidate = 3600

const escapeCell = (value: string) => value.replace(/\|/g, "/")

export const GET = async () => {
  const platforms = resolveProductHuntAlternatives()
  const checks = await loadLatestDirectoryChecks()
  const summary = summarizeDirectoryChecks(
    platforms.map(({ directory }) => directory),
    checks
  )
  const measuredCount = summary.dofollow + summary.nofollow
  const canonicalUrl = toAbsoluteUrl(ROUTES.PRODUCTHUNT_ALTERNATIVES)

  const tableRows = platforms
    .map(({ item, directory }) => {
      const check = checks.get(directory.slug)
      const groupTitle =
        PRODUCT_HUNT_ALTERNATIVE_GROUPS.find((g) => g.id === item.group)
          ?.title ?? item.group
      const checkLabel = check
        ? DIRECTORY_CHECK_OUTCOME_META[check.outcome].label
        : DIRECTORY_COPY.NOT_CHECKED
      const statedRule =
        directory.freeDofollowNote ??
        directory.statedLinkPolicy ??
        DIRECTORY_COPY.NOT_STATED
      const cells = [
        `[${directory.name}](${toAbsoluteUrl(ROUTES.DIRECTORY(directory.slug))})`,
        groupTitle,
        item.cost,
        item.freeWait,
        checkLabel,
        statedRule,
      ]
      return `| ${cells.map(escapeCell).join(" | ")} |`
    })
    .join("\n")

  const groupSections = PRODUCT_HUNT_ALTERNATIVE_GROUPS.map((group) => {
    if (group.id === "communities") {
      const items = PRODUCT_HUNT_COMMUNITIES.map((community) => {
        const guideLine =
          community.internalGuideHref && community.internalGuideLabel
            ? `\n  - Guide: [${community.internalGuideLabel}](${toAbsoluteUrl(community.internalGuideHref)})`
            : ""
        return `### ${community.name}
- **Best for**: ${community.bestFor}
- **Format**: ${community.format} (${community.linkPolicy})
- **URL**: ${community.url}${guideLine}`
      }).join("\n\n")
      return `## ${group.title}

${group.subtitle}

${items}`
    }

    const groupPlatforms = platforms.filter(({ item }) => item.group === group.id)
    const items = groupPlatforms
      .map(({ item, directory }) => {
        const check = checks.get(directory.slug)
        const checkLabel = check
          ? DIRECTORY_CHECK_OUTCOME_META[check.outcome].label
          : DIRECTORY_COPY.NOT_CHECKED
        const compareLine = directory.comparisonPath
          ? `\n- **Comparison**: [${directory.name} vs ${SITE_CONFIG.name}](${toAbsoluteUrl(directory.comparisonPath)})`
          : ""
        return `### ${directory.name}
- **Best for**: ${item.bestFor}
- **Verdict**: ${item.verdict}
- **Cost**: ${item.cost}
- **Free wait**: ${item.freeWait}
- **Launch window**: ${item.launchWindow}
- **Latest link check**: ${checkLabel}
- **Review & link check**: ${toAbsoluteUrl(ROUTES.DIRECTORY(directory.slug))}${compareLine}
- **Website**: ${directory.url}`
      })
      .join("\n\n")

    const permanentDirectoriesNote =
      group.id === "listings-traffic"
        ? `\n\n### Permanent software & AI directories\nBeyond launch boards, evergreen software directories such as [SaaSHub](${toAbsoluteUrl(ROUTES.DIRECTORY("saashub"))}), [AlternativeTo](${toAbsoluteUrl(ROUTES.DIRECTORY("alternativeto"))}), and [Findly.tools](${toAbsoluteUrl(ROUTES.DIRECTORY("findly-tools"))}) keep sending comparison traffic all year. Browse all verified directories in the [launch directory database](${toAbsoluteUrl(ROUTES.DIRECTORIES)}).`
        : ""

    return `## ${group.title} (${groupPlatforms.length})

${group.subtitle}

${items}${permanentDirectoriesNote}`
  }).join("\n\n---\n\n")

  const faqSection = PRODUCT_HUNT_ALTERNATIVES_FAQS.map(
    (faq) => `### ${faq.question}\n${faq.answer}`
  ).join("\n\n")

  const content = `# ${PRODUCT_HUNT_ALTERNATIVES_TITLE}

> You do not have to rely on one 24-hour Product Hunt slot where an editorial team decides who reaches the homepage. These ${PRODUCT_HUNT_ALTERNATIVES_COUNT} launch platforms cover weekly developer boards, pre-launch waitlists, and permanent directories — and we run a machine check on a live listing from each one every week so you know whether the link is actually dofollow before you pay or embed a badge.

- Canonical URL: ${canonicalUrl}
- Facts checked: ${formatLongDate(PRODUCT_HUNT_ALTERNATIVES_CHECKED_ON)}
${summary.lastCheckedAt ? `- Links machine-checked: ${formatLongDate(summary.lastCheckedAt.toISOString())}\n` : ""}- Direct comparison: [Product Hunt vs LaunchNests](${toAbsoluteUrl(ROUTES.PRODUCTHUNT_ALTERNATIVE)})
- Disclosure: ${COMPARISON_BIAS_NOTE}

---

## Weekly machine link check across all ${PRODUCT_HUNT_ALTERNATIVES_COUNT} sites

${
  measuredCount > 0
    ? `${summary.dofollow} of ${measuredCount} checked launch sites returned a dofollow link on a real sample listing in our latest automated run.`
    : "We download one live listing per directory each week and inspect the HTML link attribute."
}

| Platform & Review | Group | Price | Free launch wait | Weekly link check | Stated free link rule |
|---|---|---|---|---|---|
${tableRows}

---

${groupSections}

---

## How to sequence these around Product Hunt

1. **Pre-launch & evergreen first**: Submit early to [BetaList](${toAbsoluteUrl(ROUTES.DIRECTORY("betalist"))}) and [Launching Next](${toAbsoluteUrl(ROUTES.DIRECTORY("launching-next"))}) if you are collecting waitlist signups, and list on [LaunchNests](${toAbsoluteUrl(ROUTES.DIRECTORY("launchnests"))}) early so your permanent page and "Built With" tech-stack links are live before launch day.
2. **Launch week & communities**: Pair a week on [DevHunt](${toAbsoluteUrl(ROUTES.DIRECTORY("devhunt"))}) with a Show HN thread and your scheduled [Product Hunt](${toAbsoluteUrl(ROUTES.PRODUCTHUNT_ALTERNATIVE)}) day. Check [free dofollow directories](${toAbsoluteUrl(ROUTES.DIRECTORIES_FREE_DOFOLLOW)}) before embedding any reciprocal badge.

---

## Frequently asked questions

${faqSection}
`

  return createMarkdownResponse(content, canonicalUrl)
}
