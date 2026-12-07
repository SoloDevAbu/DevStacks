import type { Metadata } from "next"
import { FilteredDirectoryPage } from "@/components/directories/filtered-directory-page"
import { DIRECTORY_FACTS_CHECKED_ON } from "@/constants/directories"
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
import {
  filterDofollowDirectories,
  filterFreeDofollowDirectories,
} from "@/utils/directories/filters"
import { summarizeDirectoryChecks } from "@/utils/directories/summary"
import { buildSocialMetadata, canonicalWithMarkdown } from "@/utils/seo"

export const revalidate = 3600

const PAGE_PATH = ROUTES.DIRECTORIES_DOFOLLOW
const PAGE_URL = `${SITE_CONFIG.url}${PAGE_PATH}`
const PAGE_TITLE = "Dofollow Launch Directories (Verified Weekly)"
const SEARCH_TITLE = `Dofollow Startup & SaaS Launch Directories (${new Date().getFullYear()})`
const PAGE_DESCRIPTION =
  "Launch platforms and software directories where our weekly HTML check found a dofollow link on a real product listing, with pricing and stated link policies."

export const metadata: Metadata = {
  title: SEARCH_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: [
    "dofollow directories",
    "dofollow launch directories",
    "dofollow backlink directories",
    "SaaS dofollow directories",
    "startup directories with dofollow links",
  ],
  alternates: canonicalWithMarkdown(PAGE_URL),
  ...buildSocialMetadata({
    title: SEARCH_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
  }),
}

const DofollowDirectoriesPage = async () => {
  const checks = await loadLatestDirectoryChecks()
  const dofollowDirectories = filterDofollowDirectories(
    LAUNCH_DIRECTORIES,
    checks
  )
  const freeDofollowCount = filterFreeDofollowDirectories(
    LAUNCH_DIRECTORIES,
    checks
  ).length
  const summary = summarizeDirectoryChecks(LAUNCH_DIRECTORIES, checks)

  const stats = [
    { label: "Verified dofollow", value: dofollowDirectories.length },
    { label: "With free option", value: freeDofollowCount },
    { label: "Directories tracked", value: summary.total },
    { label: "Nofollow on sample", value: summary.nofollow },
  ]

  const unifiedLd = buildEntityGraph([
    breadcrumbSchema([
      { name: "Home", url: SITE_CONFIG.url },
      {
        name: "Launch Directories",
        url: `${SITE_CONFIG.url}${ROUTES.DIRECTORIES}`,
      },
      { name: "Dofollow Directories", url: PAGE_URL },
    ]),
    collectionPageSchema({
      name: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      url: PAGE_URL,
      dateModified:
        summary.lastCheckedAt ?? new Date(DIRECTORY_FACTS_CHECKED_ON),
      items: dofollowDirectories.map((directory) => ({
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
      <FilteredDirectoryPage
        pillLabel="Verified dofollow directories"
        breadcrumbLabel="Dofollow"
        title={PAGE_TITLE}
        description={PAGE_DESCRIPTION}
        pagePath={PAGE_PATH}
        directories={dofollowDirectories}
        checks={checks}
        lastCheckedAt={summary.lastCheckedAt}
        stats={stats}
        sectionTitle="Directories checked as dofollow"
        sectionSubtitle="Filtered from our weekly check of real product listings. Open any directory for its sample listing, stated link policy, and check history."
        siblingLinks={[
          { label: "Free dofollow", href: ROUTES.DIRECTORIES_FREE_DOFOLLOW },
          {
            label: "Link check report",
            href: ROUTES.DIRECTORIES_LINK_CHECK_REPORT,
          },
        ]}
      />
    </>
  )
}

export default DofollowDirectoriesPage
