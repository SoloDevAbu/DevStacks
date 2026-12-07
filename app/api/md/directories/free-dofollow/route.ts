import { LAUNCH_DIRECTORIES } from "@/constants/launch-directories"
import { ROUTES } from "@/constants/routes"
import { loadLatestDirectoryChecks } from "@/lib/directories/latest-checks"
import { createMarkdownResponse } from "@/lib/seo/markdown-twins"
import { filterFreeDofollowDirectories } from "@/utils/directories/filters"
import { buildFilteredDirectoriesMarkdown } from "@/utils/directories/markdown"
import { toAbsoluteUrl } from "@/utils/urls"

export const revalidate = 3600

export const GET = async () => {
  const latestChecks = await loadLatestDirectoryChecks()
  const directories = filterFreeDofollowDirectories(
    LAUNCH_DIRECTORIES,
    latestChecks
  )

  return createMarkdownResponse(
    buildFilteredDirectoriesMarkdown({
      title: "Free Dofollow Launch Directories",
      description:
        "Launch platforms and software directories with a free listing option where a real listing checked as dofollow, shown next to each directory's stated free-vs-paid and badge conditions.",
      canonicalPath: ROUTES.DIRECTORIES_FREE_DOFOLLOW,
      directories,
      latestChecks,
      includeStatedPolicy: true,
    }),
    toAbsoluteUrl(ROUTES.DIRECTORIES_FREE_DOFOLLOW)
  )
}
