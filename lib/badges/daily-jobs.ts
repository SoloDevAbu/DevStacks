import { BADGE_CHECK } from "@/constants/badges"
import { recheckDueBadges } from "@/lib/badges/recheck-badges"
import { sendWeeklyWinnerEmails } from "@/lib/email/weekly-winners"
import { pruneExpiredRateLimitBuckets } from "@/lib/rate-limit-db"

const DEFAULT_JOBS = {
  sendWinnerEmails: () => sendWeeklyWinnerEmails(),
  recheckBadges: (limit: number) => recheckDueBadges(new Date(), limit),
  pruneRateLimits: pruneExpiredRateLimitBuckets,
}

// Resolves to null on failure, so one job can never stop the next.
const runJob = async <T>(
  name: string,
  job: () => Promise<T>
): Promise<T | null> => {
  try {
    return await job()
  } catch (err) {
    console.error(`[Cron] ${name} failed:`, err)
    return null
  }
}

// Cloudflare's Free plan allows 50 external requests per run, and every email, badge page and
// redirect is one. Emails go first and take their share out of the badge batch, so a Monday sends no
// more requests than any other day and slow badge pages can't use up the winners' share.
export const runDailyBadgeJobs = async ({
  sendWinnerEmails,
  recheckBadges,
  pruneRateLimits,
} = DEFAULT_JOBS) => {
  const winnerEmails = await runJob("Weekly winner emails", sendWinnerEmails)
  const badgeLimit = BADGE_CHECK.BATCH_SIZE - (winnerEmails?.attempted ?? 0)
  const [badges] = await Promise.all([
    runJob("Badge check", () => recheckBadges(badgeLimit)),
    runJob("Rate limit cleanup", pruneRateLimits),
  ])

  return {
    isOk: winnerEmails?.failed === 0 && badges !== null,
    winnerEmails,
    badges,
  }
}
