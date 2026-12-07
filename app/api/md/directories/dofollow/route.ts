import { LAUNCH_DIRECTORIES } from "@/constants/launch-directories"
import { ROUTES } from "@/constants/routes"
import { loadLatestDirectoryChecks } from "@/lib/directories/latest-checks"
import { createMarkdownResponse } from "@/lib/seo/markdown-twins"
import { filterDofollowDirectories } from "@/utils/directories/filters"
import { buildFilteredDirectoriesMarkdown } from "@/utils/directories/markdown"
import { toAbsoluteUrl } from "@/utils/urls"

export const revalidate = 3600

export const GET = async () => {
  const latestChecks = await loadLatestDirectoryChecks()
  const directories = filterDofollowDirectories(
    LAUNCH_DIRECTORIES,
    latestChecks
  )

  return createMarkdownResponse(
    buildFilteredDirectoriesMarkdown({
      title: "Dofollow Launch Directories",
      description:
        "Launch platforms and software directories whose latest weekly HTML check found a dofollow link on a real product listing.",
      canonicalPath: ROUTES.DIRECTORIES_DOFOLLOW,
      directories,
      latestChecks,
    }),
    toAbsoluteUrl(ROUTES.DIRECTORIES_DOFOLLOW)
  )
}
