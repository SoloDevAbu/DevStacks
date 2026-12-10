import Link from "next/link"
import { CheckMethodology } from "@/components/directories/check-methodology"
import { DirectoryTable } from "@/components/directories/directory-table"
import { DirectoryStatGrid } from "@/components/directories/stat-grid"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { RelatedResources } from "@/components/shared/related-resources"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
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
  comparisonCategoryPill,
  comparisonH1,
  comparisonHeroWrapper,
  comparisonLeadParagraph,
  comparisonPageContainer,
  comparisonSectionSubtitle,
  comparisonSectionTitle,
  comparisonTableCard,
  comparisonTrustBar,
  inlineTextLink,
} from "@/utils/styles"

const KIND_ORDER = [
  DIRECTORY_KIND.LAUNCH_PLATFORM,
  DIRECTORY_KIND.SOFTWARE_DIRECTORY,
  DIRECTORY_KIND.AI_DIRECTORY,
] as const

interface FilteredDirectoriesPageProps {
  path: string
  breadcrumbLabel: string
  categoryPill: string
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
  categoryPill,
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

      <PageBreadcrumb
        items={[
          { name: "Home", href: ROUTES.HOME },
          { name: "Launch Directories", href: ROUTES.DIRECTORIES },
          { name: breadcrumbLabel },
        ]}
      />

      <div className={comparisonPageContainer}>
        <header className={comparisonHeroWrapper}>
          <div className={comparisonCategoryPill}>
            <span>{categoryPill}</span>
          </div>

          <h1 className={comparisonH1}>{title}</h1>

          <p className={comparisonLeadParagraph}>{description}</p>

          <div className={comparisonTrustBar}>
            <span>{formatDirectoryPricesCheckedLabel(matching)}</span>
            <span>·</span>
            <span>
              Links machine-checked{" "}
              {allSummary.lastCheckedAt
                ? formatLongDate(allSummary.lastCheckedAt.toISOString())
                : DIRECTORY_COPY.NOT_CHECKED}
            </span>
            <span>·</span>
            <Link
              href={ROUTES.DIRECTORIES_LINK_CHECK_REPORT}
              className="hover:text-slate-900 hover:underline"
            >
              View full check report
            </Link>
          </div>

          <nav aria-label="Directory filters" className={compareLinkList}>
            {filterNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={item.href === path ? "page" : undefined}
                className={
                  item.href === path
                    ? `${compareLinkPill} border-slate-900 font-semibold text-slate-900`
                    : compareLinkPill
                }
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </header>

        <DirectoryStatGrid stats={stats} />

        {showFreeConditions && matching.length > 0 && (
          <section className="flex flex-col gap-4">
            <div>
              <h2 className={comparisonSectionTitle}>
                Free-tier link conditions (verified)
              </h2>
              <p className={comparisonSectionSubtitle}>
                Every directory below gave a dofollow link on a real listing in
                our latest weekly check and supports a free path to dofollow.
                Check whether a reciprocal badge or upvote threshold applies.
              </p>
            </div>
            <div className={comparisonTableCard}>
              <Table containerClassName="overflow-x-auto" className="text-xs">
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead>Directory</TableHead>
                    <TableHead>Free path</TableHead>
                    <TableHead>Condition & sample note</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {matching.map((directory) => (
                    <TableRow key={directory.slug}>
                      <TableCell className="min-w-36 align-top font-semibold text-slate-900">
                        <Link
                          href={ROUTES.DIRECTORY(directory.slug)}
                          className="hover:text-blue-600 hover:underline"
                        >
                          {directory.name}
                        </Link>
                      </TableCell>
                      <TableCell className="min-w-44 align-top font-mono text-slate-700">
                        {directory.freeDofollowPolicy &&
                        directory.freeDofollowPolicy !== "none"
                          ? FREE_DOFOLLOW_POLICY_LABELS[
                              directory.freeDofollowPolicy
                            ]
                          : DIRECTORY_COPY.NOT_STATED}
                      </TableCell>
                      <TableCell className="min-w-64 align-top whitespace-normal text-slate-600">
                        {directory.freeDofollowNote ??
                          directory.statedLinkPolicy ??
                          directory.freeOption ??
                          DIRECTORY_COPY.NOT_STATED}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {excludedPaidNote && (
              <p className="text-xs leading-relaxed text-slate-600">
                {excludedPaidNote}{" "}
                <Link
                  href={ROUTES.DIRECTORIES_DOFOLLOW}
                  className={inlineTextLink}
                >
                  See all {allSummary.dofollow} measured dofollow directories →
                </Link>
              </p>
            )}
          </section>
        )}

        {KIND_ORDER.map((kind) => {
          const group = matching.filter((directory) => directory.kind === kind)
          if (group.length === 0) return null

          return (
            <section key={kind} id={kind} className="flex flex-col gap-4">
              <div>
                <h2 className={comparisonSectionTitle}>
                  {DIRECTORY_KIND_PLURAL_LABELS[kind]} ({group.length})
                </h2>
                <p className={comparisonSectionSubtitle}>
                  Verified weekly against a live listing URL. Open any directory
                  for its source links and check history.
                </p>
              </div>
              <DirectoryTable directories={group} checks={checks} />
            </section>
          )
        })}

        <CheckMethodology />

        <RelatedResources currentPath={path} />
      </div>
    </>
  )
}
