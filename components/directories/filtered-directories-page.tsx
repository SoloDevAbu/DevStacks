import Link from "next/link"
import { CheckMethodology } from "@/components/directories/check-methodology"
import { DirectoryLink } from "@/components/directories/directory-link"
import { DirectoryTable } from "@/components/directories/directory-table"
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
import { AI_PROMPTS } from "@/lib/prompts"
import { cn } from "@/lib/utils"
import type { LaunchDirectory } from "@/types/directory"
import { formatLongDate } from "@/utils/date"
import {
  FREE_DOFOLLOW_POLICY_LABELS,
  formatDirectoryPricesCheckedLabel,
  getLatestDirectoryFactsDate,
  summarizeDirectoryChecks,
} from "@/utils/directories/summary"
import {
  compareLinkList,
  compareLinkPill,
  compareLinkPillActive,
  inlineTextLink,
  pageHeaderMeta,
  pageRow,
  pageRowText,
} from "@/utils/styles"

const KIND_ORDER = [
  DIRECTORY_KIND.LAUNCH_PLATFORM,
  DIRECTORY_KIND.SOFTWARE_DIRECTORY,
  DIRECTORY_KIND.AI_DIRECTORY,
] as const

const FREE_CONDITION_COLUMNS = [
  "Directory",
  "Free path",
  "Condition & sample note",
] as const

interface FilteredDirectoriesPageProps {
  path: string
  breadcrumbLabel: string
  title: string
  description: string
  filter: (
    directory: LaunchDirectory,
    checks: Awaited<ReturnType<typeof loadLatestDirectoryChecks>>
  ) => boolean
  showFreeConditions?: boolean
  excludedPaidNote?: string
}

export const FilteredDirectoriesPage = async ({
  path,
  breadcrumbLabel,
  title,
  description,
  filter,
  showFreeConditions = false,
  excludedPaidNote,
}: FilteredDirectoriesPageProps) => {
  const checks = await loadLatestDirectoryChecks()
  const allSummary = summarizeDirectoryChecks(LAUNCH_DIRECTORIES, checks)
  const matching = LAUNCH_DIRECTORIES.filter((directory) =>
    filter(directory, checks)
  )
  const matchingSummary = summarizeDirectoryChecks(matching, checks)

  const stats = [
    { label: "Matching directories", value: matching.length },
    { label: "Tracked overall", value: LAUNCH_DIRECTORIES.length },
    { label: "Measured dofollow total", value: allSummary.dofollow },
    { label: "Offer a free listing", value: matchingSummary.withFreeOption },
  ]

  const factsDate = new Date(getLatestDirectoryFactsDate(matching))
  const dateModified =
    allSummary.lastCheckedAt && allSummary.lastCheckedAt > factsDate
      ? allSummary.lastCheckedAt
      : factsDate

  const pageUrl = `${SITE_CONFIG.url}${path}`
  const unifiedLd = buildEntityGraph([
    breadcrumbSchema([
      { name: "Home", url: SITE_CONFIG.url },
      {
        name: "Launch Directories",
        url: `${SITE_CONFIG.url}${ROUTES.DIRECTORIES}`,
      },
      { name: breadcrumbLabel, url: pageUrl },
    ]),
    collectionPageSchema({
      name: title,
      description,
      url: pageUrl,
      dateModified,
      items: matching.map((directory) => ({
        name: directory.name,
        url: `${SITE_CONFIG.url}${ROUTES.DIRECTORY(directory.slug)}`,
        description: directory.summary,
      })),
    }),
  ])

  const filterNav = [
    { label: "All directories", href: ROUTES.DIRECTORIES },
    { label: "Dofollow directories", href: ROUTES.DIRECTORIES_DOFOLLOW },
    {
      label: "Free dofollow directories",
      href: ROUTES.DIRECTORIES_FREE_DOFOLLOW,
    },
    {
      label: "Weekly link check report",
      href: ROUTES.DIRECTORIES_LINK_CHECK_REPORT,
    },
  ]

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
            { name: breadcrumbLabel },
          ]}
        />
        <PageHeader
          heading={title}
          description={description}
          aiPrompt={AI_PROMPTS.directories}
          askAiLabel="ASK AI ABOUT DIRECTORIES"
          metrics={
            <>
              <p className={pageHeaderMeta}>
                <span>{formatDirectoryPricesCheckedLabel(matching)}</span>
                <span>
                  Links machine-checked{" "}
                  {allSummary.lastCheckedAt
                    ? formatLongDate(allSummary.lastCheckedAt.toISOString())
                    : DIRECTORY_COPY.NOT_CHECKED}
                </span>
              </p>
              <nav aria-label="Directory filters" className={compareLinkList}>
                {filterNav.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={item.href === path ? "page" : undefined}
                    className={cn(
                      compareLinkPill,
                      item.href === path && compareLinkPillActive
                    )}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </>
          }
        />

        <DirectoryStatGrid stats={stats} />

        {showFreeConditions && matching.length > 0 && (
          <PageSection
            title="Free-tier link conditions (verified)"
            description="Every directory below gave a dofollow link on a real listing in our latest weekly check and supports a free path to dofollow. Check whether a reciprocal badge or upvote threshold applies."
            flush
          >
            <DashedTable
              columns={FREE_CONDITION_COLUMNS}
              rows={matching.map((directory) => [
                <DirectoryLink key="name" directory={directory} />,
                directory.freeDofollowPolicy &&
                directory.freeDofollowPolicy !== "none"
                  ? FREE_DOFOLLOW_POLICY_LABELS[directory.freeDofollowPolicy]
                  : DIRECTORY_COPY.NOT_STATED,
                directory.freeDofollowNote ??
                  directory.statedLinkPolicy ??
                  directory.freeOption ??
                  DIRECTORY_COPY.NOT_STATED,
              ])}
            />
            {excludedPaidNote && (
              <div className={pageRow}>
                <p className={pageRowText}>
                  {excludedPaidNote}{" "}
                  <Link
                    href={ROUTES.DIRECTORIES_DOFOLLOW}
                    className={inlineTextLink}
                  >
                    See all {allSummary.dofollow} measured dofollow directories
                    →
                  </Link>
                </p>
              </div>
            )}
          </PageSection>
        )}

        {KIND_ORDER.map((kind) => {
          const group = matching.filter((directory) => directory.kind === kind)
          if (group.length === 0) return null

          return (
            <PageSection
              key={kind}
              id={kind}
              title={`${DIRECTORY_KIND_PLURAL_LABELS[kind]} (${group.length})`}
              description="Verified weekly against a live listing URL. Open any directory for its source links and check history."
              flush
            >
              <DirectoryTable directories={group} checks={checks} />
            </PageSection>
          )
        })}

        <CheckMethodology />

        <RelatedGuides currentPath={path} />
      </div>
    </>
  )
}
