import fs from "node:fs"
import path from "node:path"
import { and, eq, isNotNull, ne } from "drizzle-orm"
import type { db } from "@/db"
import { products, tools, users } from "@/db/schema"
import { getLaunchWeekAvailability } from "@/db/queries/launches/availability"
import { EMAIL_OFFER_SOURCE } from "@/constants/email"
import type { LaunchItemType } from "@/constants/launches"
import { SUBMISSION_STATUS } from "@/constants/moderation"
import { TIER } from "@/constants/plans"
import type { SubmitWeek } from "@/constants/routes"
import { SITE_CONFIG } from "@/constants/site"
import { getSoonerOfferUrl } from "@/lib/email/sooner-offer"
import { getISOWeekRange } from "@/utils/iso-weeks"
import { getSoonerOffer } from "@/utils/launches/sooner-offer"
import { formatWeekDates } from "@/utils/launches/week-choice"

const OUT_FLAG = "--out"

// Anything unexpected stops the run. Values are never echoed: one could be a pasted address.
export const parseQueuedMakersArgs = (
  argv: readonly string[]
): { outPath: string | null } => {
  let outPath: string | null = null
  for (let i = 0; i < argv.length; i++) {
    const [flag, ...rest] = argv[i].split("=")
    if (flag !== OUT_FLAG || outPath !== null) {
      throw new Error(
        `Unknown or repeated argument. The only option is ${OUT_FLAG} <path to a new .csv file>.`
      )
    }
    const value = argv[i].includes("=") ? rest.join("=") : argv[++i]
    if (!value || value.startsWith("-")) {
      throw new Error(`${OUT_FLAG} needs a path to a new .csv file.`)
    }
    outPath = value
  }
  return { outPath }
}

// The list holds people's email addresses, so it must never end up in a commit. Links are followed
// first, and every folder above is checked, which also covers other checkouts of the project.
export const resolveOutPath = (outPath: string): string => {
  const folder = path.dirname(path.resolve(outPath))
  if (!fs.existsSync(folder)) {
    throw new Error("The folder for the CSV doesn't exist.")
  }
  const realFolder = fs.realpathSync.native(folder)
  let current = realFolder
  while (true) {
    if (fs.existsSync(path.join(current, ".git"))) {
      throw new Error(
        "The CSV holds email addresses, so it can't be written inside a Git repository. Pick a folder outside it."
      )
    }
    const parent = path.dirname(current)
    if (parent === current) break
    current = parent
  }
  return path.join(realFolder, path.basename(outPath))
}

export interface QueuedListing {
  id: string
  itemType: LaunchItemType
  name: string
  slug: string
  status: string
  tier: string
  isDeleted: boolean
  launchYear: number | null
  launchWeek: number | null
  makerName: string
  email: string
}

export interface QueuedMaker {
  email: string
  name: string
  listing: QueuedListing
  booked: SubmitWeek
  offered: SubmitWeek
}

const weekStart = ({ year, week }: SubmitWeek) =>
  getISOWeekRange(year, week).startDate.getTime()

// One row per address. A maker with several queued listings gets the one that waits longest, since
// that one gains the most.
export const selectQueuedMakers = (
  listings: readonly QueuedListing[],
  weeks: Awaited<ReturnType<typeof getLaunchWeekAvailability>>["weeks"],
  now: Date = new Date()
): QueuedMaker[] => {
  const makers = new Map<string, QueuedMaker>()
  for (const listing of [...listings].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    const offered = getSoonerOffer({ listing, weeks, now })
    if (!offered || !listing.launchYear || !listing.launchWeek) continue

    const email = listing.email.trim().toLowerCase()
    const booked = { year: listing.launchYear, week: listing.launchWeek }
    const known = makers.get(email)
    if (known && weekStart(known.booked) >= weekStart(booked)) continue
    makers.set(email, {
      email,
      name: listing.makerName,
      listing,
      booked,
      offered,
    })
  }
  return [...makers.values()].sort((a, b) => (a.email < b.email ? -1 : 1))
}

type ReadClient = Pick<typeof db, "select">

const readQueuedListings = async (
  client: ReadClient,
  itemType: LaunchItemType
): Promise<QueuedListing[]> => {
  const table = itemType === "tool" ? tools : products
  const rows = await client
    .select({
      id: table.id,
      name: table.name,
      slug: table.slug,
      status: table.status,
      tier: table.tier,
      isDeleted: table.isDeleted,
      launchYear: table.launchYear,
      launchWeek: table.launchWeek,
      makerName: users.name,
      email: users.email,
    })
    .from(table)
    .innerJoin(users, eq(table.submitterId, users.id))
    .where(
      and(
        eq(table.tier, TIER.FREE),
        eq(table.isDeleted, false),
        ne(table.status, SUBMISSION_STATUS.REJECTED),
        isNotNull(table.launchYear),
        isNotNull(table.launchWeek)
      )
    )
  return rows.map((row) => ({ ...row, itemType }))
}

export const findQueuedMakers = async (
  client: ReadClient,
  now: Date = new Date()
): Promise<QueuedMaker[]> => {
  const { weeks } = await getLaunchWeekAvailability(client)
  const queued = [
    ...(await readQueuedListings(client, "product")),
    ...(await readQueuedListings(client, "tool")),
  ]
  return selectQueuedMakers(queued, weeks, now)
}

const CSV_COLUMNS = [
  "email",
  "name",
  "listing",
  "booked_date",
  "offered_date",
  "upgrade_link",
] as const

const toCsvCell = (value: string) => `"${value.replace(/"/g, '""')}"`

// Spreadsheets run text that starts like a formula, and makers choose their own names.
const toPlainText = (value: string) => {
  const text = value.replace(/\s+/g, " ").trim()
  return /^[=+\-@]/.test(text) ? `'${text}` : text
}

// The script runs on the owner's computer, where the site's address defaults to localhost.
const toLiveUrl = (href: string) => {
  const { pathname, search } = new URL(href)
  return new URL(`${pathname}${search}`, `https://${SITE_CONFIG.domain}`).href
}

// Excel on Windows garbles an en dash in a CSV file.
const toCsvDates = (week: SubmitWeek) =>
  formatWeekDates(week).replace(/\s*–\s*/g, " - ")

export const toQueuedMakersCsv = (makers: readonly QueuedMaker[]): string =>
  [
    [...CSV_COLUMNS],
    ...makers.map(({ email, name, listing, booked, offered }) => [
      email,
      toPlainText(name),
      toPlainText(listing.name),
      toCsvDates(booked),
      toCsvDates(offered),
      toLiveUrl(getSoonerOfferUrl(listing, EMAIL_OFFER_SOURCE.QUEUED)),
    ]),
  ]
    .map((row) => `${row.map(toCsvCell).join(",")}\r\n`)
    .join("")
