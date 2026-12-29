import type { Metadata } from "next"
import Link from "next/link"
import { CheckMethodology } from "@/components/directories/check-methodology"
import { DirectoryLink } from "@/components/directories/directory-link"
import { MeasuredLink } from "@/components/directories/measured-link"
import { DirectoryStatGrid } from "@/components/directories/stat-grid"
import { DashedTable } from "@/components/shared/dashed-table"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { PageHeader } from "@/components/shared/page-header"
import { PageSection } from "@/components/shared/page-section"
import { RelatedGuides } from "@/components/shared/related-guides"
import {
  DIRECTORY_COPY,
  DIRECTORY_KIND,
  DIRECTORY_KIND_PLURAL_LABELS,
} from "@/constants/directories"
import { LAUNCH_DIRECTORIES } from "@/constants/launch-directories"
import { ROUTES } from "@/constants/routes"
import { SITE_CONFIG } from "@/constants/site"
import { loadLatestDirectoryChecks } from "@/lib/directories/latest-checks"
import {
  breadcrumbSchema,
  buildEntityGraph,
  collectionPageSchema,
  safeJsonLd,
} from "@/lib/seo/schema"
import { formatLongDate } from "@/utils/date"
import {
  formatDirectoryPricesCheckedLabel,
  getLatestDirectoryFactsDate,
  summarizeDirectoryChecks,
  toPercent,
} from "@/utils/directories/summary"
import { AI_PROMPTS } from "@/lib/prompts"
import { buildSocialMetadata } from "@/utils/seo"
import {
  bulletDot,
  bulletItem,
  bulletList,
  compareLinkList,
  compareLinkPill,
  inlineTextLink,
  pageHeaderMeta,
  textRowLink,
} from "@/utils/styles"

export const revalidate = 86400

const PAGE_PATH = ROUTES.DIRECTORIES_LINK_CHECK_REPORT
const PAGE_URL = `${SITE_CONFIG.url}${PAGE_PATH}`
const PAGE_TITLE = "Do Launch Directories Give Dofollow Links?"
const SEARCH_TITLE = "Dofollow Launch Directories: Link Check Report"
const PAGE_DESCRIPTION = `We check a real listing on ${LAUNCH_DIRECTORIES.length} launch platforms and software directories every week. Which ones give a dofollow link today, which are nofollow, and what each one claims.`

export const metadata: Metadata = {
  title: SEARCH_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: [
    "dofollow launch directories",
    "dofollow directories list",
    "do startup directories give backlinks",
    "nofollow vs dofollow directory links",
    "launch directory backlinks",
  ],
  alternates: { canonical: PAGE_URL },
  ...buildSocialMetadata({
    title: SEARCH_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
  }),
}

const KIND_ORDER = [
  DIRECTORY_KIND.LAUNCH_PLATFORM,
  DIRECTORY_KIND.SOFTWARE_DIRECTORY,
  DIRECTORY_KIND.AI_DIRECTORY,
] as const

const KIND_COLUMNS = [
  "Type",
  "Directories",
  "Free listing",
  "Dofollow",
  "Nofollow",
  "Not measured",
] as const

const POLICY_COLUMNS = [
  "Directory",
  "What the directory says",
  "Measured on a real listing",
] as const

const LinkCheckReportPage = async () => {
  const checks = await loadLatestDirectoryChecks()
  const summary = summarizeDirectoryChecks(LAUNCH_DIRECTORIES, checks)
  const measured = summary.dofollow + summary.nofollow
  const dofollowShare = toPercent(summary.dofollow, measured)

  const stats = [
    { label: "Directories tracked", value: summary.total },
    { label: "Measured on a real listing", value: measured },
    {
      label: "Dofollow share of measured",
      value: measured > 0 ? `${dofollowShare}%` : DIRECTORY_COPY.NOT_MEASURED,
    },
    { label: "Offer a free listing", value: summary.withFreeOption },
  ]

  const findings = [
    `${summary.dofollow} of the ${measured} directories we could measure gave a real listing a dofollow link (${dofollowShare}%). The other ${summary.nofollow} were nofollow.`,
    `${summary.unmeasured} of ${summary.total} could not be measured: the link is added by JavaScript, the site blocks automated checks, or there is no public sample listing.`,
    `${summary.withFreeOption} of ${summary.total} offer a free listing. Many give free listings a nofollow link and paid ones a dofollow link, so compare the measured result with the stated policy below.`,
  ]

  const kindRows = KIND_ORDER.map((kind) => ({
    kind,
    ...summarizeDirectoryChecks(
      LAUNCH_DIRECTORIES.filter((directory) => directory.kind === kind),
      checks
    ),
  }))

  const factsDate = new Date(getLatestDirectoryFactsDate(LAUNCH_DIRECTORIES))
  const dateModified =
    summary.lastCheckedAt && summary.lastCheckedAt > factsDate
      ? summary.lastCheckedAt
      : factsDate

  const unifiedLd = buildEntityGraph([
    breadcrumbSchema([
      { name: "Home", url: SITE_CONFIG.url },
      {
        name: "Launch Directories",
        url: `${SITE_CONFIG.url}${ROUTES.DIRECTORIES}`,
      },
      { name: "Link Check Report", url: PAGE_URL },
    ]),
    collectionPageSchema({
      name: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      url: PAGE_URL,
      dateModified,
      items: LAUNCH_DIRECTORIES.map((directory) => ({
        name: directory.name,
        url: `${SITE_CONFIG.url}${ROUTES.DIRECTORY(directory.slug)}`,
        description: directory.statedLinkPolicy ?? directory.summary,
      })),
    }),
  ])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(unifiedLd) }}
      />

      <div className="flex min-h-full flex-col bg-white">
        <PageBreadcrumb
          items={[
            { name: "Home", href: ROUTES.HOME },
            { name: "Launch Directories", href: ROUTES.DIRECTORIES },
            { name: "Link Check Report" },
          ]}
        />
        <PageHeader
          heading={PAGE_TITLE}
          description={
            <>
              Directories describe their links in their own words. We check
              instead: every week our checker opens one real listing on each
              directory and reads whether its link to the product is{" "}
              <Link
                href={ROUTES.GLOSSARY_TERM("dofollow-link")}
                className={inlineTextLink}
              >
                dofollow
              </Link>{" "}
              or nofollow. These are the results of the latest run.
            </>
          }
          aiPrompt={AI_PROMPTS.directories}
          askAiLabel="ASK AI ABOUT DIRECTORIES"
          metrics={
            <>
              <p className={pageHeaderMeta}>
                <span>
                  {summary.lastCheckedAt
                    ? `Links checked ${formatLongDate(summary.lastCheckedAt.toISOString())}`
                    : DIRECTORY_COPY.NOT_CHECKED}
                </span>
                <span>
                  {formatDirectoryPricesCheckedLabel(
                    LAUNCH_DIRECTORIES,
                    "Policies read"
                  )}
                </span>
              </p>
              <nav aria-label="Directory filters" className={compareLinkList}>
                <Link href={ROUTES.DIRECTORIES} className={compareLinkPill}>
                  Full directory database
                </Link>
                <Link
                  href={ROUTES.DIRECTORIES_DOFOLLOW}
                  className={compareLinkPill}
                >
                  Dofollow directories ({summary.dofollow})
                </Link>
                <Link
                  href={ROUTES.DIRECTORIES_FREE_DOFOLLOW}
                  className={compareLinkPill}
                >
                  Free dofollow directories
                </Link>
              </nav>
            </>
          }
        />

        <DirectoryStatGrid stats={stats} />

        <PageSection
          title="Key findings"
          description="Counted from the latest check of each directory."
        >
          <ul className={bulletList}>
            {findings.map((finding) => (
              <li key={finding} className={bulletItem}>
                <span className={bulletDot} aria-hidden="true" />
                <span>{finding}</span>
              </li>
            ))}
          </ul>
        </PageSection>

        <PageSection
          title="Results by directory type"
          description="Launch platforms, software directories and AI tool directories counted separately."
          flush
        >
          <DashedTable
            columns={KIND_COLUMNS}
            rows={kindRows.map((row) => [
              <Link
                key="kind"
                href={`${ROUTES.DIRECTORIES}#${row.kind}`}
                className={textRowLink}
              >
                {DIRECTORY_KIND_PLURAL_LABELS[row.kind]}
              </Link>,
              row.total,
              row.withFreeOption,
              row.dofollow,
              row.nofollow,
              row.unmeasured,
            ])}
          />
        </PageSection>

        <PageSection
          title="Stated link policy vs measured link"
          description="What each directory says about its links, next to what our checker found on a real listing."
          flush
        >
          <DashedTable
            columns={POLICY_COLUMNS}
            rows={LAUNCH_DIRECTORIES.map((directory) => [
              <DirectoryLink key="name" directory={directory} />,
              directory.statedLinkPolicy ?? DIRECTORY_COPY.NOT_STATED,
              <MeasuredLink
                key="link"
                directory={directory}
                check={checks.get(directory.slug)}
              />,
            ])}
          />
        </PageSection>

        <CheckMethodology />

        <RelatedGuides currentPath={PAGE_PATH} />
      </div>
    </>
  )
}

export default LinkCheckReportPage
