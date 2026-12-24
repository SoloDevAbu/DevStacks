import test from "node:test"
import assert from "node:assert/strict"
import {
  highestTier,
  isTierUpgrade,
  resolvePaidLaunchWeek,
} from "@/utils/launches/paid-week"
import { parseRequestedWeek } from "@/utils/payments/requested-week"
import { checkoutRequestSchema } from "@/lib/validation/payment"
import {
  ROUTES,
  formatWeekParam,
  parseWeekParam,
  SUBMIT_LAUNCH_PARAMS,
} from "@/constants/routes"
import { AD_PLACEMENT } from "@/constants/ads"

const TUESDAY_W52 = new Date("2026-12-22T10:00:00Z")
const ITEM_ID = "7b0c1a52-3f0e-4c39-9a53-2f1f6f1f0a01"

const weekOf = (result: ReturnType<typeof resolvePaidLaunchWeek>) =>
  result && [result.isoYear, result.isoWeek]

test("resolvePaidLaunchWeek keeps the current week without a request or for a public listing", () => {
  const requested = { year: 2027, week: 2 }
  assert.equal(resolvePaidLaunchWeek({ requested: null, isPublic: false, now: TUESDAY_W52 }), null)
  assert.equal(resolvePaidLaunchWeek({ requested, isPublic: true, now: TUESDAY_W52 }), null)
})

test("resolvePaidLaunchWeek uses a week that is still ahead and otherwise the next Monday", () => {
  const resolve = (year: number, week: number, now = TUESDAY_W52) =>
    resolvePaidLaunchWeek({ requested: { year, week }, isPublic: false, now })

  assert.deepEqual(weekOf(resolve(2027, 2)), [2027, 2])
  assert.equal(resolve(2027, 2)?.startDate.toISOString(), "2027-01-11T00:00:00.000Z")
  assert.deepEqual(weekOf(resolve(2026, 52)), [2026, 53])
  assert.deepEqual(weekOf(resolve(2026, 40)), [2026, 53])
})

test("resolvePaidLaunchWeek moves an unrequested listing only out of a week that has started", () => {
  const resolve = (year: number, week: number, isPublic = false) =>
    weekOf(
      resolvePaidLaunchWeek({ requested: null, saved: { year, week }, isPublic, now: TUESDAY_W52 })
    )

  assert.equal(resolve(2027, 2), null)
  assert.deepEqual(resolve(2026, 52), [2026, 53])
  assert.deepEqual(resolve(2026, 40), [2026, 53])
  assert.equal(resolve(2026, 40, true), null)
})

test("resolvePaidLaunchWeek crosses from week 53 of 2026 to week 1 of 2027", () => {
  const requested = { year: 2026, week: 53 }
  const beforeMonday = new Date("2026-12-27T23:59:59.999Z")
  const onMonday = new Date("2026-12-28T00:00:00Z")

  assert.deepEqual(
    weekOf(resolvePaidLaunchWeek({ requested, isPublic: false, now: beforeMonday })),
    [2026, 53]
  )
  const moved = resolvePaidLaunchWeek({ requested, isPublic: false, now: onMonday })
  assert.deepEqual(weekOf(moved), [2027, 1])
  assert.equal(moved?.startDate.toISOString(), "2027-01-04T00:00:00.000Z")
})

test("parseRequestedWeek reads valid metadata and ignores everything else", () => {
  const encode = (requestedWeek: unknown) => JSON.stringify({ tier: "premium", requestedWeek })
  assert.deepEqual(parseRequestedWeek(encode({ year: 2026, week: 53 })), { year: 2026, week: 53 })

  const ignored = [
    null,
    undefined,
    "",
    "{broken",
    "null",
    JSON.stringify({ itemType: "tool", isPreSubmit: false }),
    encode({ year: 2027, week: 53 }),
    encode({ year: 2027, week: 0 }),
    encode({ year: "2027", week: 1 }),
    encode({ year: 2027 }),
  ]
  for (const metadata of ignored) assert.equal(parseRequestedWeek(metadata), null)
})

test("highestTier never downgrades and isTierUpgrade rejects equal or lower plans", () => {
  assert.equal(highestTier("premium+", "premium"), "premium+")
  assert.equal(highestTier("free", "premium"), "premium")
  assert.equal(highestTier(null, undefined), "free")
  assert.equal(highestTier(), "free")
  assert.equal(isTierUpgrade("free", "premium"), true)
  assert.equal(isTierUpgrade("premium", "premium"), false)
  assert.equal(isTierUpgrade("premium+", "premium"), false)
})

test("listing checkout accepts no week or a full week, and never half of one", () => {
  const base = { paymentType: "listing", itemType: "tool", itemId: ITEM_ID, tier: "premium" }
  const accepts = (extra: object) => checkoutRequestSchema.safeParse({ ...base, ...extra }).success

  assert.equal(accepts({}), true)
  assert.equal(accepts({ launchYear: 2027, launchWeek: 1 }), true)
  assert.equal(accepts({ launchYear: 2027 }), false)
  assert.equal(accepts({ launchWeek: 1 }), false)
  assert.equal(accepts({ launchYear: 2027, launchWeek: 54 }), false)
  assert.equal(accepts({ itemType: undefined }), false)
  assert.equal(accepts({ itemType: undefined, itemId: undefined }), true)
  assert.equal(
    checkoutRequestSchema.safeParse({
      paymentType: "ad",
      placement: AD_PLACEMENT.FEED,
      toolId: ITEM_ID,
      selectedWeeks: [{ isoYear: 2027, isoWeek: 1 }],
    }).success,
    true
  )
})

test("submit URLs keep the plus sign in premium+ and carry the week", () => {
  const read = (path: string) => new URL(path, "https://example.test").searchParams

  const prepaid = read(ROUTES.SUBMIT_PREPAID_RETURN("pay-1", "premium+"))
  assert.equal(prepaid.get("tier"), "premium+")
  assert.equal(prepaid.get("payment_id"), "pay-1")
  assert.equal(prepaid.get("unlocked"), "true")

  const week = { year: 2027, week: 2 }
  const result = read(ROUTES.SUBMIT_LAUNCH_RESULT(ITEM_ID, "tool", "premium+", week))
  assert.equal(result.get(SUBMIT_LAUNCH_PARAMS.TIER), "premium+")
  assert.deepEqual(parseWeekParam(result.get(SUBMIT_LAUNCH_PARAMS.WEEK)), week)
  assert.equal(read(ROUTES.SUBMIT_LAUNCH_RESULT(ITEM_ID, "tool", "premium")).has("launchedWeek"), false)

  assert.equal(ROUTES.SUBMIT_ENTRY(), ROUTES.SUBMIT)
  const entry = read(ROUTES.SUBMIT_ENTRY({ type: "tool", tier: "premium+", week, resumeSchedule: true }))
  assert.deepEqual(Object.fromEntries(entry), {
    type: "tool",
    tier: "premium+",
    week: "2027-2",
    resume: "schedule",
  })
  assert.equal(formatWeekParam(week), "2027-2")
  for (const bad of [null, "", "2027", "2027-0", "2027-54", "27-1"]) {
    assert.equal(parseWeekParam(bad), null)
  }
})
