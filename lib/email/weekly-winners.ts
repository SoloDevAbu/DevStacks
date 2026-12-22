import { BADGE_STYLE, BADGE_TOP_PLACEMENTS } from "@/constants/badges"
import {
  EMAIL_TEMPLATE,
  WEEKLY_WINNER_EMAIL_TIMEOUT_MS,
} from "@/constants/email"
import { DASHBOARD_LISTING_PARAMS, ROUTES } from "@/constants/routes"
import { getMakerEmails } from "@/db/queries/launches/maker-emails"
import { getDashboardListingsUrl } from "@/lib/email/listing-links"
import { sendTemplateEmail, withHtmlVariant } from "@/lib/email/send"
import { getWeeklyLaunches } from "@/lib/launches/weekly-launches"
import { pickPodium, type PodiumSpot } from "@/lib/rankings/podium"
import { getBadgeSnippet } from "@/utils/badges/embed-snippet"
import { formatWeekTitle, getCurrentWeek, shiftWeek } from "@/utils/iso-weeks"
import { toAbsoluteUrl } from "@/utils/urls"

interface LaunchWeek {
  year: number
  week: number
}

const MONDAY = 1

// Read straight from the database: a cached ranking could name last week's winners from votes that
// are out of date.
const DEFAULT_SOURCES = {
  loadLaunches: ({ year, week }: LaunchWeek) =>
    getWeeklyLaunches({ year, week, limit: BADGE_TOP_PLACEMENTS }),
  loadMakerEmails: getMakerEmails,
}

const sendWinnerEmail = (
  { rank, item }: PodiumSpot,
  { year, week }: LaunchWeek,
  to: string
) => {
  const { id, name, slug, itemKind } = item
  const badgeCode = getBadgeSnippet({
    slug,
    type: itemKind,
    style: BADGE_STYLE.RANKED,
    placement: { rank, year, week },
  })

  return sendTemplateEmail({
    to,
    template: EMAIL_TEMPLATE.WEEKLY_WINNER,
    variables: {
      ...withHtmlVariant("LISTING_NAME", name),
      ...withHtmlVariant("BADGE_CODE", badgeCode),
      RANK_LABEL: `#${rank}`,
      WEEK_LABEL: formatWeekTitle(year, week),
      RESULTS_URL: toAbsoluteUrl(ROUTES.LAUNCH_WEEK(year, week)),
      BADGE_URL: getDashboardListingsUrl(
        { itemType: itemKind, name, slug },
        DASHBOARD_LISTING_PARAMS.BADGE
      ),
    },
    idempotencyKey: `weekly-winner/${id}/${year}-W${week}`,
    timeoutMs: WEEKLY_WINNER_EMAIL_TIMEOUT_MS,
  })
}

export interface WinnerEmailReport {
  attempted: number
  sent: number
  failed: number
}

const NOTHING_TO_SEND: WinnerEmailReport = { attempted: 0, sent: 0, failed: 0 }

// The job that calls this runs daily; winners are only known once their week has ended. Resend
// forgets an idempotency key after 24 hours, so a failed email can be sent again by running the job
// again on the same Monday, but on any later day that could email the other winners twice.
export const sendWeeklyWinnerEmails = async (
  now = new Date(),
  { loadLaunches, loadMakerEmails } = DEFAULT_SOURCES
): Promise<WinnerEmailReport> => {
  if (now.getUTCDay() !== MONDAY) return NOTHING_TO_SEND

  const current = getCurrentWeek(now)
  const lastWeek = shiftWeek(current.year, current.week, -1)
  const podium = pickPodium(await loadLaunches(lastWeek))
  if (podium.length === 0) return NOTHING_TO_SEND

  const emails = await loadMakerEmails(podium.map(({ item }) => item))
  const deliveries = await Promise.all(
    podium.flatMap((spot) => {
      const to = emails.get(spot.item.id)
      return to ? [sendWinnerEmail(spot, lastWeek, to)] : []
    })
  )

  const attempted = deliveries.length
  const sent = deliveries.filter(Boolean).length
  const failed = attempted - sent
  if (failed > 0) {
    console.error(
      `[Email] ${failed} of ${attempted} weekly winner emails failed for ${lastWeek.year}-W${lastWeek.week}. Run the job again before Monday 24:00 UTC.`
    )
  }

  return { attempted, sent, failed }
}
