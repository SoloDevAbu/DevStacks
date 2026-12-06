import { defineCloudflareConfig } from "@opennextjs/cloudflare"
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache"
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache"
import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue"
import queueCache from "@opennextjs/cloudflare/overrides/queue/queue-cache"
import doShardedTagCache from "@opennextjs/cloudflare/overrides/tag-cache/do-sharded-tag-cache"

export default defineCloudflareConfig({
  incrementalCache: withRegionalCache(r2IncrementalCache, {
    mode: "long-lived",
    defaultLongLivedTtlSec: 3600,
    shouldLazilyUpdateOnCacheHit: false,
  }),
  queue: queueCache(doQueue, { regionalCacheTtlSec: 120 }),
  tagCache: doShardedTagCache({
    baseShardSize: 1,
    regionalCache: true,
    regionalCacheTtlSec: 300,
    regionalCacheDangerouslyPersistMissingTags: true,
  }),
  enableCacheInterception: true,
})
