import { randomBytes, randomUUID } from "node:crypto"
import postgres from "postgres"
import { drizzle } from "drizzle-orm/postgres-js"
import { migrate } from "drizzle-orm/postgres-js/migrator"
import type { Tier } from "@/constants/plans"
import type { LaunchItemType } from "@/constants/launches"
import type { RequestedWeek } from "@/utils/launches/paid-week"
import { getISOWeekRange } from "@/utils/iso-weeks"
import { parseRefundsDue } from "@/utils/payments/refunds-due"

const LOCAL_HOSTS = ["127.0.0.1", "localhost", "[::1]"]

export const TEST_PLAN_PRODUCT = "prod_plan"
export const TEST_AD_PRODUCT = "prod_feed_ad"

export const SKIP_WITHOUT_DATABASE = process.env.TEST_DATABASE_URL
  ? false
  : "set TEST_DATABASE_URL to a disposable local Postgres server to run this test"

// Creates a fresh database on a local server and points the app's own `db` at it. These tests
// write and delete rows, so any other host is refused. Empty keys keep a developer's .env from
// supplying real email, AI or payment credentials.
export const createTestDatabase = async () => {
  const adminUrl = new URL(process.env.TEST_DATABASE_URL!)
  if (!LOCAL_HOSTS.includes(adminUrl.hostname)) {
    throw new Error("TEST_DATABASE_URL must point at a local Postgres server")
  }

  const name = `launchnests_test_${randomBytes(6).toString("hex")}`
  const admin = postgres(adminUrl.href, { max: 1, onnotice: () => {} })
  await admin.unsafe(`CREATE DATABASE ${name}`)

  const url = new URL(adminUrl)
  url.pathname = `/${name}`
  // Drizzle switches off date parsing on the client it is given, so migrations get their own.
  const migrator = postgres(url.href, { max: 1, onnotice: () => {} })
  await migrate(drizzle({ client: migrator }), { migrationsFolder: "./drizzle" })
  await migrator.end()
  const sql = postgres(url.href, { max: 2, onnotice: () => {} })

  Object.assign(process.env, {
    DATABASE_URL: url.href,
    // The app keeps one connection outside development, which would hide every race under test.
    NODE_ENV: "development",
    DODO_PAYMENTS_WEBHOOK_SECRET: `whsec_${randomBytes(24).toString("base64")}`,
    DODO_PAYMENTS_API_KEY: "",
    DODO_PRODUCT_FEED_AD_WEEKLY: TEST_AD_PRODUCT,
    RESEND_API_KEY: "",
    GEMINI_API_KEY: "",
  })

  return {
    sql,
    // Deleting the few rows a test made is far quicker than TRUNCATE, which rewrites every file.
    reset: async () => {
      await sql.unsafe(
        "DELETE FROM payments; DELETE FROM ads; DELETE FROM blogs; DELETE FROM launches; DELETE FROM products; DELETE FROM tools; DELETE FROM users;"
      )
    },
    drop: async () => {
      // `db` is a proxy that hides the client's own methods, so close the instance behind it.
      const app = globalThis as { db?: { $client: postgres.Sql } }
      await app.db?.$client.end({ timeout: 5 })
      await sql.end({ timeout: 5 })
      await admin.unsafe(`DROP DATABASE ${name} WITH (FORCE)`)
      await admin.end()
    },
  }
}

type TestSql = Awaited<ReturnType<typeof createTestDatabase>>["sql"]

export const insertUser = async (sql: TestSql) => {
  const id = randomUUID()
  await sql`INSERT INTO users (id, name, email) VALUES (${id}, 'Maker', ${`${id}@example.test`})`
  return id
}

export const insertListing = async (
  sql: TestSql,
  {
    userId,
    itemType = "product",
    year,
    week,
    tier = "free",
    status = "pending",
  }: {
    userId: string
    itemType?: LaunchItemType
    year: number
    week: number
    tier?: Tier
    status?: "pending" | "approved" | "rejected"
  }
) => {
  const id = randomUUID()
  const { startDate, endDate } = getISOWeekRange(year, week)
  const table = sql(itemType === "tool" ? "tools" : "products")
  const owner = sql(itemType === "tool" ? "tool_id" : "product_id")

  await sql`
    INSERT INTO ${table} (id, slug, name, tagline, description, website_url, submitter_id, tier, status, launch_year, launch_week, launch_date)
    VALUES (${id}, ${`item-${id}`}, 'Item', 'A tagline', 'A description', ${`https://${id}.example.test`}, ${userId}, ${tier}, ${status}, ${year}, ${week}, ${startDate})`
  await sql`
    INSERT INTO launches (${owner}, submitter_id, item_type, iso_year, iso_week, start_date, end_date, tier, status)
    VALUES (${id}, ${userId}, ${itemType}, ${year}, ${week}, ${startDate}, ${endDate}, ${tier}, ${status})`
  return id
}

export const insertPayment = async (
  sql: TestSql,
  {
    userId,
    itemId = null,
    itemType = "product",
    tier = "premium",
    status = "pending",
    requestedWeek,
    createdAt = new Date(),
    amount = 1500,
    dodoPaymentId = null,
    sessionId,
    adId = null,
  }: {
    userId: string
    itemId?: string | null
    itemType?: LaunchItemType
    tier?: Tier
    status?: string
    requestedWeek?: RequestedWeek
    createdAt?: Date
    amount?: number
    dodoPaymentId?: string | null
    // Defaults to `sess_<payment id>`; null stands for a session id that was never saved.
    sessionId?: string | null
    adId?: string | null
  }
) => {
  const id = randomUUID()
  const metadata = adId
    ? { placement: "feed" }
    : { tier, requestedWeek, dodoProductId: TEST_PLAN_PRODUCT }
  await sql`
    INSERT INTO payments (id, user_id, payment_type, tier, ad_id, tool_id, product_id, amount, status, metadata, created_at, dodo_payment_id, dodo_checkout_session_id)
    VALUES (${id}, ${userId}, ${adId ? "ad" : "listing"}, ${tier}, ${adId}, ${itemType === "tool" ? itemId : null}, ${itemType === "product" ? itemId : null}, ${amount}, ${status}, ${JSON.stringify(metadata)}, ${createdAt}, ${dodoPaymentId}, ${sessionId === undefined ? `sess_${id}` : sessionId})`
  return id
}

export const insertAd = async (
  sql: TestSql,
  {
    userId,
    productId,
    tierBonus = null,
    weeks = [10],
    status = "pending_payment",
    bookedAt = new Date(),
    discount = 0,
  }: {
    userId: string
    productId: string
    tierBonus?: Tier | null
    // Cents taken off because the listing already had the plan
    discount?: number
    // ISO weeks of 2027
    weeks?: number[]
    status?: string
    bookedAt?: Date
  }
) => {
  const id = randomUUID()
  await sql`
    INSERT INTO ads (id, user_id, product_id, placement, tier_bonus_applied, discount_amount, status)
    VALUES (${id}, ${userId}, ${productId}, 'feed', ${tierBonus}, ${discount}, ${status})`
  for (const week of weeks) {
    const { startDate, endDate } = getISOWeekRange(2027, week)
    await sql`
      INSERT INTO ad_weeks (ad_id, placement, iso_year, iso_week, start_date, end_date, status, created_at)
      VALUES (${id}, 'feed', 2027, ${week}, ${startDate}, ${endDate}, ${status}, ${bookedAt})`
  }
  return id
}

export const readAd = async (sql: TestSql, adId: string) => {
  const [row] = await sql`
    SELECT a.status, array_agg(DISTINCT w.status::text) AS weeks
    FROM ads a JOIN ad_weeks w ON w.ad_id = a.id WHERE a.id = ${adId} GROUP BY a.id`
  return { status: row.status as string, weeks: row.weeks as string[] }
}

// Makes the plan upgrade fail, which is the last write of a settlement.
export const withFailingLaunchUpdate = async (
  sql: TestSql,
  work: () => Promise<void>
) => {
  await sql.unsafe(`
    CREATE FUNCTION fail_launch() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'forced'; END $$;
    CREATE TRIGGER fail_launch BEFORE UPDATE ON launches FOR EACH ROW EXECUTE FUNCTION fail_launch();`)
  try {
    await work()
  } finally {
    await sql.unsafe("DROP TRIGGER fail_launch ON launches; DROP FUNCTION fail_launch();")
  }
}

export const insertBlog = async (
  sql: TestSql,
  {
    productId,
    status,
    publishedAt,
    generationStatus = "completed",
  }: {
    productId: string
    status: string
    publishedAt: Date | null
    generationStatus?: string
  }
) => {
  const id = randomUUID()
  await sql`
    INSERT INTO blogs (id, slug, title, meta_title, meta_description, excerpt, content, item_type, product_id, status, generation_status, published_at)
    VALUES (${id}, ${`blog-${id}`}, 'T', 'T', 'D', 'E', 'Body', 'product', ${productId}, ${status}, ${generationStatus}, ${publishedAt})`
  return id
}

export const readListing = async (
  sql: TestSql,
  id: string,
  itemType: LaunchItemType = "product"
) => {
  const table = sql(itemType === "tool" ? "tools" : "products")
  const owner = sql(itemType === "tool" ? "tool_id" : "product_id")
  const [row] = await sql`
    SELECT i.tier, i.launch_year AS year, i.launch_week AS week, i.launch_date AS date,
           l.tier AS "launchTier", l.iso_year AS "launchYear", l.iso_week AS "launchWeek",
           l.start_date AS "startDate", l.end_date AS "endDate", l.launch_status AS "launchStatus"
    FROM ${table} i JOIN launches l ON l.${owner} = i.id WHERE i.id = ${id}`
  return row
}

export const readRefundsDue = async (sql: TestSql, id: string) => {
  const [row] = await sql`SELECT metadata FROM payments WHERE id = ${id}`
  return parseRefundsDue(row.metadata)
}

export const readPaymentStatus = async (sql: TestSql, id: string) => {
  const [row] = await sql`SELECT status FROM payments WHERE id = ${id}`
  return row.status as string
}
