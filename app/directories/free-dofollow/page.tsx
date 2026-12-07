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

const PAGE_PATH = ROUTES.DIRECTORIES_FREE_DOFOLLOW
const PAGE_URL = `${SITE_CONFIG.url}${PAGE_PATH}`
const PAGE_TITLE = "Free Dofollow Launch Directories"
const SEARCH_TITLE = `Free Dofollow Startup & SaaS Directories (${new Date().getFullYear()})`
const PAGE_DESCRIPTION =
  "Launch platforms and software directories that offer a free submission option and checked as dofollow on a real listing, shown with badge and free-vs-paid link policies."

export const metadata: Metadata = {
  title: SEARCH_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: [
    "free dofollow directories",
    "free dofollow backlinks",
    "free SaaS directories dofollow",
    "free startup directories with dofollow",
    "badge dofollow directories",
  ],
  alternates: canonicalWithMarkdown(PAGE_URL),
  ...buildSocialMetadata({
    title: SEARCH_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
  }),
}

const FreeDofollowDirectoriesPage = async () => {
  const checks = await loadLatestDirectoryChecks()
  const freeDofollowDirectories = filterFreeDofollowDirectories(
    LAUNCH_DIRECTORIES,
    checks
  )
  const totalDofollow = filterDofollowDirectories(
    LAUNCH_DIRECTORIES,
    checks
  ).length
  const summary = summarizeDirectoryChecks(LAUNCH_DIRECTORIES, checks)

  const stats = [
    { label: "Free + dofollow sample", value: freeDofollowDirectories.length },
    { label: "All dofollow samples", value: totalDofollow },
    { label: "Offer free listing", value: summary.withFreeOption },
    { label: "Directories tracked", value: summary.total },
  ]

  const unifiedLd = buildEntityGraph([
    breadcrumbSchema([
      { name: "Home", url: SITE_CONFIG.url },
      {
        name: "Launch Directories",
        url: `${SITE_CONFIG.url}${ROUTES.DIRECTORIES}`,
      },
      { name: "Free Dofollow Directories", url: PAGE_URL },
    ]),
    collectionPageSchema({
      name: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      url: PAGE_URL,
      dateModified:
        summary.lastCheckedAt ?? new Date(DIRECTORY_FACTS_CHECKED_ON),
      items: freeDofollowDirectories.map((directory) => ({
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
        pillLabel="Free dofollow directories"
        breadcrumbLabel="Free Dofollow"
        title={PAGE_TITLE}
        description={PAGE_DESCRIPTION}
        pagePath={PAGE_PATH}
        directories={freeDofollowDirectories}
        checks={checks}
        lastCheckedAt={summary.lastCheckedAt}
        stats={stats}
        sectionTitle="Directories with a free option & dofollow check"
        sectionSubtitle="Some directories require a live badge on your site for a free dofollow link, or reserve dofollow for paid plans and top winners. Check the stated policy below."
        showStatedPolicies
        siblingLinks={[
          { label: "All dofollow", href: ROUTES.DIRECTORIES_DOFOLLOW },
          {
            label: "Link check report",
            href: ROUTES.DIRECTORIES_LINK_CHECK_REPORT,
          },
        ]}
      />
    </>
  )
}

export default FreeDofollowDirectoriesPage
