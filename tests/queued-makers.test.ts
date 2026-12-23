import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import test from "node:test"
import {
  parseQueuedMakersArgs,
  resolveOutPath,
  selectQueuedMakers,
  toQueuedMakersCsv,
  type QueuedListing,
} from "@/scripts/lib/queued-makers"
import { getUpcomingLaunchWeeks } from "@/utils/iso-weeks"

const NOW = new Date("2026-12-22T10:00:00Z")
const weeks = getUpcomingLaunchWeeks(NOW).map((week) => ({
  ...week,
  isFreeFull: week.isoYear === 2026 || week.isoWeek < 3,
})) as unknown as Parameters<typeof selectQueuedMakers>[1]

const queued = (overrides: Partial<QueuedListing> = {}): QueuedListing => ({
  id: "a",
  itemType: "product",
  name: "Acme",
  slug: "acme",
  status: "pending",
  tier: "free",
  isDeleted: false,
  launchYear: 2027,
  launchWeek: 3,
  makerName: "Ada",
  email: "ada@example.test",
  ...overrides,
})

test("only free listings with an earlier full week are selected", () => {
  const makers = selectQueuedMakers(
    [
      queued(),
      queued({ id: "b", email: "paid@example.test", tier: "premium" }),
      queued({ id: "c", email: "rejected@example.test", status: "rejected" }),
      queued({ id: "d", email: "deleted@example.test", isDeleted: true }),
      queued({ id: "e", email: "live@example.test", launchYear: 2026, launchWeek: 50 }),
      queued({ id: "f", email: "soonest@example.test", launchYear: 2026, launchWeek: 53 }),
      queued({ id: "g", email: "noweek@example.test", launchWeek: null }),
    ],
    weeks,
    NOW
  )
  assert.deepEqual(
    makers.map(({ email, offered }) => [email, offered]),
    [["ada@example.test", { year: 2026, week: 53 }]]
  )
})

test("each address gets one row, for the listing that waits longest", () => {
  const makers = selectQueuedMakers(
    [
      queued({ id: "b", name: "Soon", launchWeek: 2 }),
      queued({ id: "c", name: "Late", launchWeek: 5, email: " ADA@example.test" }),
      queued({ id: "a", name: "Middle", launchWeek: 3, itemType: "tool" }),
    ],
    weeks,
    NOW
  )
  assert.deepEqual(
    makers.map(({ email, listing }) => [email, listing.name]),
    [["ada@example.test", "Late"]]
  )
})

test("the CSV quotes values, disarms formulas and links to the upgrade", () => {
  const csv = toQueuedMakersCsv(
    selectQueuedMakers(
      [queued({ name: `=HYPERLINK("x"), Inc`, makerName: "Ada\r\nLovelace" })],
      weeks,
      NOW
    )
  )
  const [header, row, end] = csv.split("\r\n")
  assert.equal(
    header,
    `"email","name","listing","booked_date","offered_date","upgrade_link"`
  )
  assert.ok(
    row.startsWith(
      `"ada@example.test","Ada Lovelace","'=HYPERLINK(""x""), Inc","Jan 18 - 24","Dec 28 - Jan 3",`
    ),
    row
  )
  const link = new URL(row.split('","').at(-1)!.slice(0, -1))
  assert.equal(link.origin, "https://www.launchnests.com")
  assert.equal(link.pathname, "/dashboard/products")
  assert.deepEqual(Object.fromEntries(link.searchParams), {
    upgrade: "acme",
    utm_source: "launchnests",
    utm_medium: "email",
    utm_campaign: "launch_sooner",
    utm_content: "queued",
  })
  assert.match(csv, /^[\x20-\x7e\r\n]*$/)
  assert.equal(end, "")
})

test("nothing is written unless --out names a file", () => {
  assert.deepEqual(parseQueuedMakersArgs([]), { outPath: null })
  assert.deepEqual(parseQueuedMakersArgs(["--out", "a.csv"]), { outPath: "a.csv" })
  assert.deepEqual(parseQueuedMakersArgs(["--out=a=b.csv"]), { outPath: "a=b.csv" })
  for (const argv of [["--out"], ["--out="], ["--out", "--x"], ["s3cret"], ["--out=a", "--out=b"]]) {
    assert.throws(
      () => parseQueuedMakersArgs(argv),
      (error: Error) => !error.message.includes("s3cret")
    )
  }
})

test("a path inside a repository is refused, also through a link or another checkout", () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "queued-makers-"))
  try {
    const outside = path.join(folder, "list.csv")
    assert.equal(path.basename(resolveOutPath(outside)), "list.csv")
    assert.throws(() => resolveOutPath("list.csv"), /Git repository/)
    assert.throws(() => resolveOutPath("scripts/list.csv"), /Git repository/)

    const link = path.join(folder, "link")
    fs.symlinkSync(path.resolve("scripts"), link, "junction")
    assert.throws(() => resolveOutPath(path.join(link, "list.csv")), /Git repository/)

    fs.mkdirSync(path.join(folder, "other", "deep"), { recursive: true })
    fs.writeFileSync(path.join(folder, "other", ".git"), "gitdir: elsewhere")
    assert.throws(
      () => resolveOutPath(path.join(folder, "other", "deep", "list.csv")),
      /Git repository/
    )
    assert.throws(() => resolveOutPath(path.join(folder, "missing", "a.csv")), /doesn't exist/)
  } finally {
    fs.rmSync(folder, { recursive: true, force: true })
  }
})

test("a failed run never prints the address or password", () => {
  const run = () =>
    execFileSync(process.execPath, ["--import", "tsx", "scripts/queued-makers.ts"], {
      env: {
        ...process.env,
        DATABASE_URL: "postgres://user:s3cret@127.0.0.1:1/none",
      },
      stdio: "pipe",
    })
  assert.throws(run, (error: { stdout: Buffer; stderr: Buffer }) => {
    const output = `${error.stdout}${error.stderr}`
    assert.match(output, /Database: 127\.0\.0\.1/)
    assert.ok(!output.includes("s3cret"), output)
    return true
  })
})
