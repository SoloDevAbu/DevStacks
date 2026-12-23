import { randomBytes, randomUUID } from "node:crypto"
import { createServer } from "node:http"
import type { AddressInfo } from "node:net"
import postgres from "postgres"
import { drizzle } from "drizzle-orm/postgres-js"
import { migrate } from "drizzle-orm/postgres-js/migrator"
import type { LaunchItemType } from "@/constants/launches"
import type { Tier } from "@/constants/plans"

const LOCAL_HOSTS = ["127.0.0.1", "localhost", "[::1]"]

export const SKIP_WITHOUT_DATABASE = process.env.TEST_DATABASE_URL
  ? false
  : "set TEST_DATABASE_URL to a disposable local Postgres server to run this test"

// Creates a fresh database on a local server and points the app's own `db` at it. These tests
// write and delete rows, so any other host is refused.
export const createStoryDatabase = async () => {
  const adminUrl = new URL(process.env.TEST_DATABASE_URL!)
  if (!LOCAL_HOSTS.includes(adminUrl.hostname)) {
    throw new Error("TEST_DATABASE_URL must point at a local Postgres server")
  }

  const name = `launchnests_story_${randomBytes(6).toString("hex")}`
  const admin = postgres(adminUrl.href, { max: 1, onnotice: () => {} })
  await admin.unsafe(`CREATE DATABASE ${name}`)

  const url = new URL(adminUrl)
  url.pathname = `/${name}`
  const migrator = postgres(url.href, { max: 1, onnotice: () => {} })
  await migrate(drizzle({ client: migrator }), { migrationsFolder: "./drizzle" })
  await migrator.end()
  const sql = postgres(url.href, { max: 2, onnotice: () => {} })

  // NODE_ENV gives the app more than one connection. Blank keys keep a developer's .env from
  // supplying real credentials.
  Object.assign(process.env, {
    DATABASE_URL: url.href,
    NODE_ENV: "development",
    RESEND_API_KEY: "",
    INDEXNOW_KEY: "",
  })

  return {
    sql,
    reset: () =>
      sql.unsafe(
        "DELETE FROM admin_audit_log; DELETE FROM blogs; DELETE FROM products; DELETE FROM tools; DELETE FROM users;"
      ),
    drop: async () => {
      const app = globalThis as { db?: { $client: postgres.Sql } }
      await app.db?.$client.end({ timeout: 5 })
      await sql.end({ timeout: 5 })
      await admin.unsafe(`DROP DATABASE ${name} WITH (FORCE)`)
      await admin.end()
    },
  }
}

type StorySql = Awaited<ReturnType<typeof createStoryDatabase>>["sql"]

export const insertUser = async (sql: StorySql) => {
  const id = randomUUID()
  await sql`INSERT INTO users (id, name, email) VALUES (${id}, 'Maker', ${`${id}@example.test`})`
  return id
}

export const insertListing = async (
  sql: StorySql,
  {
    userId,
    tier,
    launchDate,
    itemType = "product",
    status = "approved",
    isDeleted = false,
  }: {
    userId: string | null
    tier: Tier
    launchDate: Date | null
    itemType?: LaunchItemType
    status?: string
    isDeleted?: boolean
  }
) => {
  const id = randomUUID()
  // An http address is never fetched, so no test leaves this computer.
  await sql`
    INSERT INTO ${sql(itemType === "tool" ? "tools" : "products")}
      (id, slug, name, tagline, description, website_url, submitter_id, tier, status, launch_date, is_deleted)
    VALUES (${id}, ${`item-${id}`}, 'Acme', 'Ship faster', 'Acme deploys apps', 'http://acme.test',
      ${userId}, ${tier}, ${status}, ${launchDate}, ${isDeleted})`
  return id
}

type Reply = { status?: number; body?: unknown; stall?: boolean }

// Stands in for the Gemini API. `reply` decides each answer; a stalled one is never sent.
export const startFakeModel = async () => {
  const state: { reply: () => Reply | Promise<Reply>; calls: number } = {
    reply: () => ({ stall: true }),
    calls: 0,
  }
  const server = createServer(async (_req, res) => {
    state.calls += 1
    const { status = 200, body, stall } = await state.reply()
    if (stall) return
    res.writeHead(status, { "content-type": "application/json" })
    res.end(JSON.stringify(body))
  })
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  Object.assign(process.env, {
    GEMINI_API_KEY: "test-key",
    GEMINI_MODEL: "test-model",
    GOOGLE_GEMINI_BASE_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
  })

  return {
    state,
    stop: () => {
      server.closeAllConnections()
      server.close()
    },
  }
}

const modelReply = (json: unknown): Reply => ({
  body: {
    candidates: [
      {
        content: { role: "model", parts: [{ text: JSON.stringify(json) }] },
        finishReason: "STOP",
      },
    ],
  },
})

const textOf = (words: number) => Array(words).fill("word").join(" ")

export const modelStory = (
  words: number,
  slug = "acme-deploys-apps",
  fields: Record<string, unknown> = {}
): Reply =>
  modelReply({
    title: "Acme: Deploys Apps",
    slug,
    metaTitle: "Acme",
    metaDescription: "Acme deploys apps.",
    excerpt: "Acme deploys apps.",
    verdictSummary: "Acme deploys apps for small teams.",
    pros: [],
    cons: [],
    faqs: [],
    contentMarkdown: `## What it is\n\n${textOf(words - 3)}`,
    ...fields,
  })

export const modelAdditions = (words: number): Reply =>
  modelReply({ additions: [{ heading: "What it is", markdown: textOf(words) }] })
