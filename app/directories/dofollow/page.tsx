import type { Metadata } from "next"
import { FilteredDirectoriesPage } from "@/components/directories/filtered-directories-page"
import { DIRECTORY_COPY } from "@/constants/directories"
import { LAUNCH_DIRECTORIES } from "@/constants/launch-directories"
import { ROUTES } from "@/constants/routes"
import { SITE_CONFIG } from "@/constants/site"
import { loadLatestDirectoryChecks } from "@/lib/directories/latest-checks"
import { formatLongDate } from "@/utils/date"
import {
  isDofollowDirectory,
  summarizeDirectoryChecks,
} from "@/utils/directories/summary"
import { buildSocialMetadata, canonicalWithMarkdown } from "@/utils/seo"

export const revalidate = 86400

const PAGE_PATH = ROUTES.DIRECTORIES_DOFOLLOW
const PAGE_URL = `${SITE_CONFIG.url}${PAGE_PATH}`

export const generateMetadata = async (): Promise<Metadata> => {
  const checks = await loadLatestDirectoryChecks()
  const summary = summarizeDirectoryChecks(LAUNCH_DIRECTORIES, checks)
  const measured = summary.dofollow + summary.nofollow
  const checkedLabel = summary.lastCheckedAt
    ? formatLongDate(summary.lastCheckedAt.toISOString())
    : DIRECTORY_COPY.NOT_CHECKED

  const title = `Dofollow Launch & AI Directories (${new Date().getFullYear()} Checked)`
  const description = `${summary.dofollow} of ${measured} measured launch, software, and AI directories gave a real listing a dofollow link in our weekly check (checked ${checkedLabel}).`

  return {
    title,
    description,
    keywords: [
      "dofollow launch directories",
      "dofollow startup directories",
      "dofollow backlink directories 2026",
      "verified dofollow directories",
    ],
    alternates: canonicalWithMarkdown(PAGE_URL),
    ...buildSocialMetadata({
      title,
      description,
      url: PAGE_URL,
    }),
  }
}

const DofollowDirectoriesPage = () => (
  <FilteredDirectoriesPage
    path={PAGE_PATH}
    breadcrumbLabel="Dofollow Directories"
    categoryPill="Verified dofollow directories"
    title="Dofollow Launch & AI Tool Directories (Checked Weekly)"
    description="Only the launch platforms, software directories, and AI directories whose real sample listing returned a crawlable dofollow link in our latest weekly HTML check."
    filter={isDofollowDirectory}
  />
)

export default DofollowDirectoriesPage
