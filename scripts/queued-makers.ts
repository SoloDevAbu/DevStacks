import "dotenv/config"
import fs from "node:fs"
import { drizzle } from "drizzle-orm/postgres-js"
import postgres from "postgres"
import { describeDatabase, describeError } from "./lib/catalog-tools-cli"
import {
  findQueuedMakers,
  parseQueuedMakersArgs,
  resolveOutPath,
  toQueuedMakersCsv,
} from "./lib/queued-makers"

// Lists the makers whose free launch could move to an earlier paid week, for one email the owner
// sends by hand. It only reads the database, and prints counts unless --out names a file.
//
//   npx tsx scripts/queued-makers.ts
//   npx tsx scripts/queued-makers.ts --out "C:/Users/me/Documents/queued-makers.csv"
const main = async () => {
  const { outPath } = parseQueuedMakersArgs(process.argv.slice(2))
  const target = outPath ? resolveOutPath(outPath) : null

  const databaseUrl = process.env.DATABASE_URL
  const database = databaseUrl ? describeDatabase(databaseUrl) : null
  if (!databaseUrl || !database) {
    throw new Error("DATABASE_URL is missing or can't be read safely.")
  }
  console.log(`Database: ${database.address}`)
  console.log(`Project: ${database.projectRef ?? "not a Supabase address"}`)

  const client = postgres(databaseUrl, { max: 1, prepare: false })
  try {
    const makers = await drizzle({ client }).transaction(
      (tx) => findQueuedMakers(tx),
      { accessMode: "read only" }
    )
    console.log(`Makers with an earlier paid week to offer: ${makers.length}`)

    if (!target) {
      console.log("Nothing was written. Add --out <path> to save the list.")
      return
    }
    // "wx" refuses to replace a file that already exists.
    fs.writeFileSync(target, toQueuedMakersCsv(makers), {
      flag: "wx",
      mode: 0o600,
    })
    console.log(`Saved ${makers.length} rows. Delete the file after sending.`)
  } finally {
    await client.end()
  }
}

main().catch((error) => {
  console.error(`Failed: ${describeError(error)}`)
  process.exitCode = 1
})
