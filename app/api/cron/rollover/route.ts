import { type NextRequest, NextResponse, after } from "next/server"
import { revalidatePath, revalidateTag } from "next/cache"
import { CATALOG_CACHE_TAGS, ROLLOVER_HARD_EXPIRE_TAGS } from "@/constants/cache"
import { ROUTES } from "@/constants/routes"
import { HOMEPAGE_LIMITS } from "@/constants/rankings"
import { getWeeklyLaunches } from "@/lib/launches/weekly-launches"
import { getCurrentWeek, shiftWeek } from "@/utils/iso-weeks"
import { isCronAuthorized } from "@/lib/auth/cron"
import { revalidateEntityPath, revalidateHubs } from "@/lib/cache/revalidate"
import { advanceLaunchStatuses } from "@/db/queries/launches/advance-status"
import { warmPaths } from "@/lib/cache/warm"
import { submitToIndexNow } from "@/lib/seo/indexnow"
import { getListingPath } from "@/utils/urls"
import { getLiveBlogPathsForItems } from "@/db/queries/blogs"
import type { RankedItem } from "@/lib/rankings/types"

export const dynamic = "force-dynamic"

const ROLLOVER_HUB_PATHS = [ROUTES.HOME, ROUTES.UPCOMING]

const ROLLOVER_WARM_EXTRA_PATHS = [
  ROUTES.UNEED_ALTERNATIVE,
  ROUTES.DIRECTORY("uneed"),
  "/api/md/compare/uneed",
  "/api/md/directories/uneed",
]

const ROLLOVER_MACHINE_PATHS = [
  ROUTES.UPCOMING_MARKDOWN,
  ROUTES.LLMS_TXT,
  ROUTES.LLMS_FULL_TXT,
  ROUTES.AI_SNAPSHOT,
  ROUTES.FEED,
]

// A launch going live adds a listing to its maker's profile and its category page, which no mutation
// signals and which read the database directly.
const ROLLOVER_PAGE_PATTERNS = [
  ROUTES.MAKER_PATTERN,
  "/tools/category/[slug]",
  "/products/category/[slug]",
]

// A tool's alternatives and built-with pages answer 404 until it launches, and that 404 is cached.
const getLaunchedPagePaths = (item: RankedItem): string[] =>
  item.itemKind === "tool"
    ? [
        getListingPath(item),
        ROUTES.ALTERNATIVES(item.slug),
        ROUTES.BUILT_WITH(item.slug),
      ]
    : [getListingPath(item)]

// Scheduled launches go live when the ISO week turns over (Monday 00:00 UTC), which no mutation
// signals. Every listing query hides future-week launches, so the cron expires all listing caches
// and the new launches' own pages (cached as upcoming until now), re-renders the pages that list the
// new week and pings IndexNow so crawlers and AI search pick them up without waiting for a recrawl.
// The IndexNow result is part of the response, which worker.ts writes to the Workers logs.
export const POST = async (req: NextRequest) => {
  if (!isCronAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  CATALOG_CACHE_TAGS.forEach((tag) =>
    revalidateTag(tag, ROLLOVER_HARD_EXPIRE_TAGS.includes(tag) ? { expire: 0 } : "max")
  )
  revalidateHubs()
  ROLLOVER_WARM_EXTRA_PATHS.forEach((path) => revalidatePath(path))
  ROLLOVER_PAGE_PATTERNS.forEach((pattern) => revalidatePath(pattern, "page"))

  const { year, week } = getCurrentWeek()
  const [launches, launchStatuses] = await Promise.all([
    getWeeklyLaunches({
      year,
      week,
      limit: HOMEPAGE_LIMITS.WEEKLY_LAUNCHES_MAX,
    }),
    advanceLaunchStatuses({ year, week }),
  ])
  const launchPaths = launches.map(getListingPath)
  launches.flatMap(getLaunchedPagePaths).forEach((path) => {
    revalidateEntityPath(path)
    revalidateEntityPath(`/api/md${path}`)
  })
  const weekPath = ROUTES.LAUNCH_WEEK(year, week)
  const prev = shiftWeek(year, week, -1)
  const prevWeekPath = ROUTES.LAUNCH_WEEK(prev.year, prev.week)
  revalidatePath(prevWeekPath)
  revalidatePath(`/api/md${prevWeekPath}`)
  const blogPaths = await getLiveBlogPathsForItems({
    toolIds: launches
      .filter((item) => item.itemKind === "tool")
      .map((item) => item.id),
    productIds: launches
      .filter((item) => item.itemKind === "product")
      .map((item) => item.id),
  })

  after(() =>
    warmPaths([
      ...ROLLOVER_HUB_PATHS,
      weekPath,
      prevWeekPath,
      ...ROLLOVER_WARM_EXTRA_PATHS,
      ...ROLLOVER_MACHINE_PATHS,
    ])
  )
  const indexNow = await submitToIndexNow([
    ...ROLLOVER_HUB_PATHS,
    weekPath,
    ...launchPaths,
    ...blogPaths,
  ])

  return NextResponse.json({
    year,
    week,
    launches: launchPaths.length,
    blogs: blogPaths.length,
    launchStatuses,
    indexNow,
  })
}
