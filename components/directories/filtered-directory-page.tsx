import Link from "next/link"
import { CheckMethodology } from "@/components/directories/check-methodology"
import { DirectoryTable } from "@/components/directories/directory-table"
import { DirectoryStatGrid } from "@/components/directories/stat-grid"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { RelatedResources } from "@/components/shared/related-resources"
import {
  DIRECTORY_COPY,
  DIRECTORY_FACTS_CHECKED_ON,
} from "@/constants/directories"
import { ROUTES } from "@/constants/routes"
import type { DirectoryCheck, LaunchDirectory } from "@/types/directory"
import { formatLongDate } from "@/utils/date"
import {
  comparisonCategoryPill,
  comparisonH1,
  comparisonHeroWrapper,
  comparisonLeadParagraph,
  comparisonPageContainer,
  comparisonSectionSubtitle,
  comparisonSectionTitle,
  comparisonTrustBar,
  dashedFrame,
  dashedFrameRow,
  inlineTextLink,
} from "@/utils/styles"

interface FilteredDirectoryPageProps {
  pillLabel: string
  breadcrumbLabel: string
  title: string
  description: string
  pagePath: string
  directories: readonly LaunchDirectory[]
  checks: ReadonlyMap<string, DirectoryCheck>
  lastCheckedAt: Date | null
  stats: ReadonlyArray<{ label: string; value: string | number }>
  sectionTitle: string
  sectionSubtitle: string
  showStatedPolicies?: boolean
  siblingLinks: ReadonlyArray<{ label: string; href: string }>
}

export const FilteredDirectoryPage = ({
  pillLabel,
  breadcrumbLabel,
  title,
  description,
  pagePath,
  directories,
  checks,
  lastCheckedAt,
  stats,
  sectionTitle,
  sectionSubtitle,
  showStatedPolicies = false,
  siblingLinks,
}: FilteredDirectoryPageProps) => (
  <>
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
          <span>{pillLabel}</span>
        </div>

        <h1 className={comparisonH1}>{title}</h1>

        <p className={comparisonLeadParagraph}>{description}</p>

        <div className={comparisonTrustBar}>
          <span>
            Prices checked {formatLongDate(DIRECTORY_FACTS_CHECKED_ON)}
          </span>
          {lastCheckedAt ? (
            <>
              <span>·</span>
              <span>
                Links checked {formatLongDate(lastCheckedAt.toISOString())}
              </span>
            </>
          ) : (
            <>
              <span>·</span>
              <span>{DIRECTORY_COPY.NOT_CHECKED}</span>
            </>
          )}
          {siblingLinks.map(({ label, href }) => (
            <span key={href} className="inline-flex items-center gap-3">
              <span>·</span>
              <Link href={href} className={inlineTextLink}>
                {label}
              </Link>
            </span>
          ))}
        </div>
      </header>

      <DirectoryStatGrid stats={stats} />

      <section className="flex flex-col gap-4">
        <div>
          <h2 className={comparisonSectionTitle}>
            {sectionTitle} ({directories.length})
          </h2>
          <p className={comparisonSectionSubtitle}>{sectionSubtitle}</p>
        </div>

        {directories.length > 0 ? (
          <DirectoryTable directories={directories} checks={checks} />
        ) : (
          <div className={dashedFrame}>
            <div className={dashedFrameRow}>
              <p className="text-sm text-slate-600">
                No verified link checks are available in this snapshot yet.
                Browse the{" "}
                <Link href={ROUTES.DIRECTORIES} className={inlineTextLink}>
                  full launch directory database
                </Link>{" "}
                or the{" "}
                <Link
                  href={ROUTES.DIRECTORIES_LINK_CHECK_REPORT}
                  className={inlineTextLink}
                >
                  link check report
                </Link>{" "}
                for all tracked directories and stated policies.
              </p>
            </div>
          </div>
        )}
      </section>

      {showStatedPolicies && directories.length > 0 && (
        <section className="flex flex-col gap-4">
          <div>
            <h2 className={comparisonSectionTitle}>
              Stated free-vs-paid & badge conditions
            </h2>
            <p className={comparisonSectionSubtitle}>
              A sample listing checked as dofollow may be on a paid tier or
              require a live backlink badge on your site. Read each
              directory&apos;s stated policy before submitting.
            </p>
          </div>
          <div className={dashedFrame}>
            {directories.map((directory) => (
              <div key={directory.slug} className={dashedFrameRow}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <Link
                    href={ROUTES.DIRECTORY(directory.slug)}
                    className="text-sm font-bold text-slate-900 hover:text-indigo-600 hover:underline"
                  >
                    {directory.name}
                  </Link>
                  <span className="text-xs text-slate-500">
                    Free: {directory.freeOption ?? DIRECTORY_COPY.NOT_STATED}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  <strong className="font-semibold text-slate-800">
                    Stated link policy:{" "}
                  </strong>
                  {directory.statedLinkPolicy ?? DIRECTORY_COPY.NOT_STATED}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <CheckMethodology />

      <RelatedResources currentPath={pagePath} />
    </div>
  </>
)
