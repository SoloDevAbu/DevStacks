import "dotenv/config"
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net"
import { getCloudflareContext } from "@opennextjs/cloudflare"
import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"
import * as schema from "./schema"

type Database = ReturnType<typeof createDb>

// Supabase Connection Pooling requires prepare: false when using transaction pooler (port 6543)
// and works seamlessly across both direct and pooled connections.
// A short connect_timeout surfaces an unreachable database long before Next's 60s prerender limit.
const createDb = (
  connectionString: string,
  max: number,
  isWorkers = false
) =>
  drizzle({
    client: postgres(connectionString, {
      prepare: false,
      max,
      connect_timeout: 10,
      ...(isWorkers ? { idle_timeout: 5, max_lifetime: 30 } : {}),
    }),
  })

const isWorkersRuntime =
  typeof navigator !== "undefined" &&
  navigator.userAgent === "Cloudflare-Workers"

// Workers forbid reusing a socket opened by another request, so each request gets its own client.
// The request's ExecutionContext is the key, letting the client be collected once the request ends.
const requestDbs = new WeakMap<object, Database>()

const getWorkersDb = () => {
  const { env, ctx } = getCloudflareContext()
  const existing = requestDbs.get(ctx)
  if (existing) return existing

  const instance = createDb(
    env.HYPERDRIVE?.connectionString ?? process.env.DATABASE_URL!,
    2,
    true
  )
  requestDbs.set(ctx, instance)
  return instance
}

const globalForDb = globalThis as unknown as { db: Database | undefined }

const DEV_POOL_MAX = 10
const CLOUDFLARE_BUILD_POOL_MAX = 5

// Local builds prerender in many parallel workers, so each keeps a single connection to stay under
// the pooler limit. Cloudflare builds have one worker, and with one connection every query queued
// behind the others until the build came close to Cloudflare's 20 minute limit. `next dev` also
// serves concurrent requests from one process.
const getNodePoolMax = () => {
  if (process.env.NODE_ENV === "development") return DEV_POOL_MAX
  return process.env.WORKERS_CI ? CLOUDFLARE_BUILD_POOL_MAX : 1
}

const getNodeDb = () => {
  if (globalForDb.db) return globalForDb.db

  // Node tries each resolved address for only 250ms by default. When the database is farther
  // than that (or IPv6 is unroutable), every address fails with an ETIMEDOUT AggregateError.
  setDefaultAutoSelectFamilyAttemptTimeout(2000)
  globalForDb.db = createDb(process.env.DATABASE_URL!, getNodePoolMax())
  return globalForDb.db
}

const getDb = () => (isWorkersRuntime ? getWorkersDb() : getNodeDb())

// Resolved on every property access so module-level consumers (e.g. the Better Auth adapter)
// always talk to the client that belongs to the current request.
export const db = new Proxy({} as Database, {
  get: (_, property) => {
    const instance = getDb()
    const value = Reflect.get(instance, property)
    return typeof value === "function" ? value.bind(instance) : value
  },
})

export { schema }
