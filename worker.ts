// Custom Worker entry: the OpenNext-generated handler plus a scheduled() handler for the weekly
// launch rollover, the badge re-check and the launch directory link check. `.open-next/worker.js` only exists after `opennextjs-cloudflare build`.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import { default as openNextHandler, DOQueueHandler as BaseDOQueueHandler, DOShardedTagCache } from "./.open-next/worker.js"
import { CRON, ROLLOVER_MARKER_PREFIX } from "./constants/cron"
import { ROUTES } from "./constants/routes"
import { SITE_CONFIG } from "./constants/site"
import { getCurrentWeek } from "./utils/iso-weeks"
import { withEdgeCache } from "./lib/cache/edge-cache"
import { runCronRoutes } from "./lib/cron/run-routes"

interface MarkerBucket {
  head: (key: string) => Promise<unknown>
  put: (key: string, value: string) => Promise<unknown>
}

interface CronEnv {
  CRON_SECRET?: string
  WORKER_SELF_REFERENCE?: { fetch: (request: Request) => Promise<Response> }
  NEXT_INC_CACHE_R2_BUCKET?: MarkerBucket
}

interface ScheduledContext {
  waitUntil: (promise: Promise<unknown>) => void
}

interface ScheduledEvent {
  cron: string
}

const triggerCronRoute = async (
  env: CronEnv,
  route: string
): Promise<boolean> => {
  if (!env.CRON_SECRET || !env.WORKER_SELF_REFERENCE) {
    console.error("[Cron] CRON_SECRET or WORKER_SELF_REFERENCE is missing")
    return false
  }

  const response = await env.WORKER_SELF_REFERENCE.fetch(
    new Request(`https://${SITE_CONFIG.domain}${route}`, {
      method: "POST",
      headers: { authorization: `Bearer ${env.CRON_SECRET}` },
    })
  )
  console.log(`[Cron] ${route} ${response.status}: ${await response.text()}`)
  return response.ok
}

// The 00:30 retry exists only for a failed 00:00 run. Without this marker it re-ran every Monday,
// expiring every cache and pinging IndexNow twice for the same launches.
const runRollover = async (env: CronEnv, isRetry: boolean) => {
  const { year, week } = getCurrentWeek()
  const marker = `${ROLLOVER_MARKER_PREFIX}${year}-W${week}`
  const bucket = env.NEXT_INC_CACHE_R2_BUCKET

  if (isRetry && (await bucket?.head(marker))) {
    console.log(
      `[Cron] Rollover for ${year}-W${week} already ran, retry skipped`
    )
    return
  }

  const succeeded = await triggerCronRoute(env, ROUTES.CRON_ROLLOVER)
  if (succeeded) await bucket?.put(marker, new Date().toISOString())
}

const worker = {
  fetch: withEdgeCache(openNextHandler.fetch),
  scheduled: (event: ScheduledEvent, env: CronEnv, ctx: ScheduledContext) => {
    if (event.cron === CRON.BADGE_CHECK) {
      ctx.waitUntil(
        runCronRoutes(
          [ROUTES.CRON_BADGE_CHECK, ROUTES.CRON_DIRECTORY_CHECK],
          (route) => triggerCronRoute(env, route)
        )
      )
      return
    }
    ctx.waitUntil(runRollover(env, event.cron === CRON.ROLLOVER_RETRY))
  },
}

export default worker

const MAX_ALARM_RETRIES_PER_RUN = 5

interface QueueContext {
  exports?: { default?: CronEnv["WORKER_SELF_REFERENCE"] }
}

interface FailedQueueEntry {
  msg: { MessageDeduplicationId?: string }
  retryCount: number
  nextAlarmMs: number
}

// Cap retries per alarm invocation to stay well below Workers' 50-subrequest limit and delete
// settled rows from SQLite `failed_state` so hibernated DOs never replay completed revalidations.
export class DOQueueHandler extends BaseDOQueueHandler {
  // Previews have no WORKER_SELF_REFERENCE because a service binding would call the live Worker.
  // The loopback export keeps page refreshes inside the preview.
  constructor(ctx: QueueContext, env: CronEnv) {
    super(ctx, {
      ...env,
      WORKER_SELF_REFERENCE: env.WORKER_SELF_REFERENCE ?? ctx.exports?.default,
    })
  }

  async executeRevalidation(msg: { MessageDeduplicationId?: string }) {
    await super.executeRevalidation(msg)
    const dedupId = msg?.MessageDeduplicationId
    const state = this as unknown as {
      disableSQLite: boolean
      routeInFailedState: Map<string, FailedQueueEntry>
      sql: { exec: (query: string, ...params: unknown[]) => void }
    }
    if (
      dedupId &&
      !state.disableSQLite &&
      !state.routeInFailedState.has(dedupId)
    ) {
      try {
        state.sql.exec("DELETE FROM failed_state WHERE id = ?", dedupId)
      } catch {
        // Ignore cleanup errors if SQLite is disabled or table not initialized yet.
      }
    }
  }

  async alarm() {
    const state = this as unknown as {
      routeInFailedState: Map<string, FailedQueueEntry>
      addAlarm: () => Promise<void>
    }
    const entries = Array.from(state.routeInFailedState.values())
    if (entries.length === 0) return

    const now = Date.now()
    const due = entries
      .filter(({ nextAlarmMs }) => nextAlarmMs <= now)
      .sort((a, b) => a.nextAlarmMs - b.nextAlarmMs)
    const batch = (
      due.length > 0
        ? due
        : entries.sort((a, b) => a.nextAlarmMs - b.nextAlarmMs).slice(0, 1)
    ).slice(0, MAX_ALARM_RETRIES_PER_RUN)

    for (const event of batch) {
      await this.executeRevalidation(event.msg)
    }

    if (state.routeInFailedState.size > 0) {
      await state.addAlarm()
    }
  }
}

export { DOShardedTagCache }
