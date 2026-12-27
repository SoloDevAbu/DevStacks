import assert from "node:assert/strict"
import test from "node:test"
import { TIER } from "@/constants/plans"
import { ROUTES } from "@/constants/routes"
import { getPurchasedTier } from "@/utils/checkout-status"
import { getUpcomingLaunchWeeks } from "@/utils/iso-weeks"
import {
  describeEarliestLaunch,
  getEarliestWeeks,
  getFreeBlockNote,
  getFreeLaunchLimit,
} from "@/utils/launches/free-limit"

// A Sunday: the next week starts in 17 hours, too soon for a review.
const NOW = new Date("2026-12-27T07:00:00Z")
const slots = (openFrom: number) =>
  getUpcomingLaunchWeeks(NOW).map((week, index) => ({
    ...week,
    isFreeFull: index < openFrom,
  }))

test("the free and paid dates skip a week that starts too soon", () => {
  const earliest = getEarliestWeeks(slots(5), NOW)
  assert.deepEqual(earliest, {
    free: { year: 2027, week: 5 },
    paid: { year: 2027, week: 1 },
  })
  assert.match(
    describeEarliestLaunch(TIER.FREE, earliest),
    /^Next free week: Feb 1/
  )
  assert.match(
    describeEarliestLaunch(TIER.PREMIUM, earliest),
    /^Launch as early as Jan 4/
  )

  const onlyFirstOpen = slots(0).map((slot, index) => ({
    ...slot,
    isFreeFull: index > 0,
  }))
  assert.deepEqual(getEarliestWeeks(onlyFirstOpen, NOW).free, {
    year: 2026,
    week: 53,
  })
})

test("Free closes when every week is full, with a way forward", () => {
  const earliest = getEarliestWeeks(slots(99), NOW)
  assert.equal(earliest.free, null)
  assert.match(
    getFreeBlockNote({ earliest }) ?? "",
    /All free spots for the next 8 weeks are taken\. Launch this one Jan 4.* with Premium for \$15, or come back on Monday/
  )
  assert.equal(
    getFreeBlockNote({ earliest: getEarliestWeeks(slots(5), NOW) }),
    null
  )
  assert.equal(getFreeBlockNote({ earliest: null }), null)
})

test("the limit names the launch that brings the maker back under it", () => {
  const dates = getUpcomingLaunchWeeks(NOW).map(({ startDate }) => startDate)
  assert.equal(getFreeLaunchLimit(dates.slice(0, 2)).isAtLimit, false)
  assert.deepEqual(getFreeLaunchLimit(dates.slice(0, 3)).opensInWeek, {
    year: 2026,
    week: 53,
  })

  // With five waiting, three must go live before fewer than three are left.
  const limit = getFreeLaunchLimit(dates.slice(0, 5))
  assert.deepEqual(limit, {
    waiting: 5,
    isAtLimit: true,
    opensInWeek: { year: 2027, week: 2 },
  })
  assert.match(
    getFreeBlockNote({ limit, earliest: getEarliestWeeks(slots(5), NOW) }) ??
      "",
    /You have 5 free launches waiting, and the limit is 3\..*once your Jan 11.* launch goes live/
  )
})

test("a listing checkout's return URL names the plan that was bought", () => {
  const tierOf = (path: string) =>
    getPurchasedTier(new URL(path, "https://example.test").searchParams)
  for (const tier of [TIER.PREMIUM, TIER.PREMIUM_PLUS]) {
    assert.equal(tierOf(ROUTES.SUBMIT_LAUNCH_RESULT("1", "tool", tier)), tier)
    assert.equal(tierOf(ROUTES.SUBMIT_PREPAID_RETURN("1", tier)), tier)
    assert.equal(
      tierOf(ROUTES.DASHBOARD_UPGRADE_RETURN("1", "tool", tier)),
      tier
    )
  }
  assert.equal(tierOf("/dashboard/ads?status=succeeded"), null)
})
