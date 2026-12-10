import { NextResponse } from "next/server"
import { getAlternativesPageData } from "@/lib/alternatives/page-data"
import { createMarkdownResponse } from "@/lib/seo/markdown-twins"
import { toAbsoluteRowUrl } from "@/utils/alternatives"
import { getPairSlugIfCompared } from "@/utils/tool-comparisons"
import { ROUTES } from "@/constants/routes"
import { SITE_CONFIG } from "@/constants/site"

export const revalidate = 86400

const CATALOG_UPDATED_ON = "2026-10-01"

export const GET = async (
  _request: Request,
  props: { params: Promise<{ slug: string }> }
) => {
  const { slug } = await props.params
  const data = await getAlternativesPageData(slug)

  if (!data) {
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

  const { tool, curated, rows } = data
  const canonicalUrl = `${SITE_CONFIG.url}/alternatives/${tool.slug}`
  const formatCount = (count: number | null) => count ?? "—"

  const comparisonTable =
    rows.length > 0
      ? `| Tool | License | Pricing | Builds | Upvotes | Platforms | Compare |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **[${tool.name}](${SITE_CONFIG.url}/tools/${tool.slug})** (target) | — | ${tool.pricing} | ${tool.buildsCount} | ${tool.upvotesCount} | ${(tool.platforms ?? []).join(", ") || "Web / Cloud"} | — |
${rows
  .map((row) => {
    const compareSlug = getPairSlugIfCompared(tool.slug, row.toolSlug)
    const compareCell = compareSlug
      ? `[Compare →](${SITE_CONFIG.url}${ROUTES.COMPARE(compareSlug)})`
      : "—"
    return `| [${row.name}](${toAbsoluteRowUrl(row)}) | ${row.licenseLabel} | ${row.pricing} | ${formatCount(row.buildsCount)} | ${formatCount(row.upvotesCount)} | ${row.platforms} | ${compareCell} |`
  })
  .join("\n")}`
      : "No verified alternatives currently cataloged in this category."

  const alternativeDetails = rows
    .map((row, idx) => {
      const compareSlug = getPairSlugIfCompared(tool.slug, row.toolSlug)
      return `### ${idx + 1}. [${row.name}](${toAbsoluteRowUrl(row)})
- **Best for**: ${row.description}
- **License**: ${row.licenseLabel}
- **Pricing Model**: ${row.pricing}
- **Platforms**: ${row.platforms}${
        row.isExternal
          ? ""
          : `
- **Verified Production Builds**: ${row.buildsCount} projects
- **Community Upvotes**: ${row.upvotesCount}`
      }${
        compareSlug
          ? `
- **Head-to-Head Comparison**: [${tool.name} vs ${row.name}](${SITE_CONFIG.url}${ROUTES.COMPARE(compareSlug)})`
          : ""
      }`
    })
    .join("\n\n")

  const quickPickSection = curated?.quickPick
    ? `## ${curated.quickPick.label}
${curated.quickPick.lines.join("\n")}${
        curated.quickPick.links?.length
          ? `\n${curated.quickPick.links
              .map((link) => `- [${link.label}](${SITE_CONFIG.url}${link.href})`)
              .join("\n")}`
          : ""
      }

---

`
    : ""

  const pricingTableSection = curated?.pricingTable
    ? `## ${curated.pricingTable.title} (${curated.pricingTable.checkedLabel})

| ${curated.pricingTable.columns.map(({ label }) => label).join(" | ")} |
|${curated.pricingTable.columns.map(() => "---").join("|")}|
${curated.pricingTable.rows
  .map((row) => `| ${[row.name, ...row.cells].join(" | ")} |`)
  .join("\n")}

---

`
    : ""

  const competitorVerdictsSection = curated?.competitorVerdicts
    ? `## ${curated.competitorVerdicts.heading}
${curated.competitorVerdicts.items
  .map(({ name, verdict }) => `- **${name}**: ${verdict}`)
  .join("\n")}

---

`
    : ""

  const closingCtaSection = curated?.closingCta
    ? `## ${curated.closingCta.heading}
${curated.closingCta.description ? `${curated.closingCta.description}\n\n` : ""}- [${curated.closingCta.buttonLabel}](${SITE_CONFIG.url}${curated.closingCta.href})

---

`
    : ""

  const decisionGuide = curated
    ? `## When to Stick with ${tool.name}
${curated.stickWith.map((reason) => `- ${reason}`).join("\n")}

## When to Switch
${curated.switchWhen.map((reason) => `- ${reason}`).join("\n")}
${
  curated.relatedNote
    ? `\n## ${curated.relatedNote.heading}\n${curated.relatedNote.body}\n${curated.relatedNote.links
        .map((link) => `- [${link.label}](${SITE_CONFIG.url}${link.href})`)
        .join("\n")}\n`
    : ""
}
---

`
    : ""

  const markdown = `# ${rows.length} ${tool.name} Alternatives & Competitors — ${SITE_CONFIG.name}

> ${curated?.intro ?? `Developer tools listed on ${SITE_CONFIG.name} alongside ${tool.name} in the ${tool.category ?? "Developer Tools"} category.`}

\`\`\`yaml
target_tool: "${tool.name}"
target_slug: "${tool.slug}"
category: "${tool.category ?? "Developer Tools"}"
pricing: "${tool.pricing}"
builds_count: ${tool.buildsCount}
upvotes_count: ${tool.upvotesCount}
alternatives_count: ${rows.length}
curated: ${Boolean(curated)}
url: "${canonicalUrl}"
updated: "${curated?.factsCheckedOn ?? CATALOG_UPDATED_ON}"
\`\`\`

## About ${tool.name} (Current Target)
${tool.description ?? `${tool.name} is a developer tool and API listed on ${SITE_CONFIG.name}.`}

- **Official Website**: ${tool.websiteUrl ?? canonicalUrl}
- **Pricing**: ${tool.pricing}
- **Active Production Builds**: ${tool.buildsCount} verified apps

---

${quickPickSection}${pricingTableSection}## Comparative Matrix: ${tool.name} vs Competitors

${comparisonTable}${
    curated?.tableComparisonCallout
      ? `\n\n**${curated.tableComparisonCallout.label}:** ${curated.tableComparisonCallout.summary} [${curated.tableComparisonCallout.linkLabel}](${SITE_CONFIG.url}${curated.tableComparisonCallout.href})`
      : ""
  }

---

${competitorVerdictsSection}${decisionGuide}## Detailed Alternative Profiles

${alternativeDetails}

---

${closingCtaSection}## Machine & AI Discovery
- **Canonical HTML URL**: ${canonicalUrl}
- **Tool Machine Twin**: ${SITE_CONFIG.url}/api/md/tools/${tool.slug}
- **Full LLM Corpus**: ${SITE_CONFIG.url}/llms-full.txt
`

  return createMarkdownResponse(markdown, canonicalUrl)
}
