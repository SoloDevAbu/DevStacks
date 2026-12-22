import { NextResponse } from "next/server"
import {
  getLaunchDirectory,
  LAUNCH_DIRECTORIES,
} from "@/constants/launch-directories"
import { ROUTES } from "@/constants/routes"
import { loadLatestDirectoryChecks } from "@/lib/directories/latest-checks"
import { getDecemberFreeSlotCallout } from "@/lib/launches/uneed-status"
import { createMarkdownResponse } from "@/lib/seo/markdown-twins"
import {
  buildDirectoryMarkdown,
  buildFilteredDirectoriesMarkdown,
} from "@/utils/directories/markdown"
import {
  isDofollowDirectory,
  isFreeDofollowDirectory,
} from "@/utils/directories/summary"
import { toAbsoluteUrl } from "@/utils/urls"

interface RouteProps {
  params: Promise<{ slug: string }>
}

export const revalidate = 3600

export const GET = async (_req: Request, props: RouteProps) => {
  const { slug } = await props.params

  if (slug === "dofollow" || slug === "free-dofollow") {
    const latestChecks = await loadLatestDirectoryChecks()
    const isFree = slug === "free-dofollow"
    const matching = LAUNCH_DIRECTORIES.filter((directory) =>
      isFree
        ? isFreeDofollowDirectory(directory, latestChecks)
        : isDofollowDirectory(directory, latestChecks)
    )
    const path = isFree
      ? ROUTES.DIRECTORIES_FREE_DOFOLLOW
      : ROUTES.DIRECTORIES_DOFOLLOW
    return createMarkdownResponse(
      buildFilteredDirectoriesMarkdown({
        title: isFree
          ? "Free Dofollow Launch Directories"
          : "Dofollow Launch & AI Tool Directories",
        description: isFree
          ? "Launch and AI directories with a verified free path to a dofollow link in our weekly HTML check."
          : "Launch, software, and AI directories that returned a verified dofollow link in our weekly HTML check.",
        path,
        directories: matching,
        latestChecks,
        includeFreeCondition: isFree,
      }),
      toAbsoluteUrl(path)
    )
  }

  const directory = getLaunchDirectory(slug)
  if (!directory) return new NextResponse("Directory Not Found", { status: 404 })

  const [latestChecks, callout] = await Promise.all([
    loadLatestDirectoryChecks(),
    directory.slug === "uneed"
      ? getDecemberFreeSlotCallout()
      : Promise.resolve(null),
  ])
  return createMarkdownResponse(
    buildDirectoryMarkdown(directory, latestChecks.get(directory.slug), callout),
    toAbsoluteUrl(ROUTES.DIRECTORY(directory.slug))
  )
}
