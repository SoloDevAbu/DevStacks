import type { Metadata } from "next"
import { FilteredDirectoriesPage } from "@/components/directories/filtered-directories-page"
import { DIRECTORY_COPY } from "@/constants/directories"
import { LAUNCH_DIRECTORIES } from "@/constants/launch-directories"
import { ROUTES } from "@/constants/routes"
import { SITE_CONFIG } from "@/constants/site"
import { loadLatestDirectoryChecks } from "@/lib/directories/latest-checks"
import { formatLongDate } from "@/utils/date"
import {
  isFreeDofollowDirectory,
  summarizeDirectoryChecks,
} from "@/utils/directories/summary"
import { buildSocialMetadata, canonicalWithMarkdown } from "@/utils/seo"

export const revalidate = 86400

const PAGE_PATH = ROUTES.DIRECTORIES_FREE_DOFOLLOW
const PAGE_URL = `${SITE_CONFIG.url}${PAGE_PATH}`

export const generateMetadata = async (): Promise<Metadata> => {
  const checks = await loadLatestDirectoryChecks()
  const summary = summarizeDirectoryChecks(LAUNCH_DIRECTORIES, checks)
  const freeDofollowCount = LAUNCH_DIRECTORIES.filter((directory) =>
    isFreeDofollowDirectory(directory, checks)
  ).length
  const checkedLabel = summary.lastCheckedAt
    ? formatLongDate(summary.lastCheckedAt.toISOString())
    : DIRECTORY_COPY.NOT_CHECKED

  const title = `Free Dofollow Launch Directories (${new Date().getFullYear()} Verified)`
  const description = `${freeDofollowCount} launch and AI directories with a verified free path to a dofollow link (badge, upvote threshold, or free queue), machine-checked ${checkedLabel}.`

  return {
    title,
    description,
    keywords: [
      "free dofollow directories",
      "free dofollow launch platforms",
      "free backlinks for startups 2026",
      "free dofollow saas directories",
    ],
    alternates: canonicalWithMarkdown(PAGE_URL),
    ...buildSocialMetadata({
      title,
      description,
      url: PAGE_URL,
    }),
  }
}

const FreeDofollowDirectoriesPage = () => (
  <FilteredDirectoriesPage
    path={PAGE_PATH}
    breadcrumbLabel="Free Dofollow Directories"
    categoryPill="Free dofollow directories"
    title="Free Dofollow Launch Directories (Verified)"
    description="Directories from our weekly link-check database that both returned a verified dofollow link on a real listing and document a free path to earn one—whether unconditionally, with a reciprocal badge, or by placing in the top ranks."
    filter={isFreeDofollowDirectory}
    showFreeConditions
    excludedPaidNote="Directories whose free tier is explicitly nofollow (such as DevHunt) or paid-only (such as BetaList and MicroLaunch) are excluded here."
  />
)

export default FreeDofollowDirectoriesPage
