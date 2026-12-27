import assert from "node:assert/strict"
import test from "node:test"
import { TIER } from "@/constants/plans"
import { isPubliclyVisible } from "@/lib/catalog/visibility"
import { shiftWeek, getCurrentWeek } from "@/utils/iso-weeks"
import {
  formatWeekDates,
  getPaidLaunchWeek,
  getPaymentWeek,
  getTierForWeek,
  isBookableWeek,
  isBookingClosed,
  isFreeWeekFull,
  isLiveListing,
  needsPaidPlan,
} from "@/utils/launches/week-choice"

// Tuesday of 2026 week 52. The next Monday starts week 53, then 2027 week 1.
const NOW = new Date("2026-12-22T12:00:00Z")
const week = (year: number, isoWeek: number) => ({ year, week: isoWeek })
const listing = (year: number, isoWeek: number, status = "pending") => ({
  status,
  launchYear: year,
  launchWeek: isoWeek,
})

test("weeks are shown as dates, across months and years", () => {
  assert.equal(formatWeekDates(week(2027, 2)), "Jan 11 – 17")
  assert.equal(formatWeekDates(week(2027, 4)), "Jan 25 – 31")
  assert.equal(formatWeekDates(week(2026, 53)), "Dec 28 – Jan 3")
})

test("a full week on Free switches to Premium and other plans stay as they are", () => {
  const full = { isFreeFull: true }
  assert.equal(getTierForWeek({ tier: TIER.FREE, ...full }), TIER.PREMIUM)
  assert.equal(
    getTierForWeek({ tier: TIER.PREMIUM_PLUS, ...full }),
    TIER.PREMIUM_PLUS
  )
  assert.equal(
    getTierForWeek({ tier: TIER.FREE, creditTier: TIER.PREMIUM, ...full }),
    TIER.FREE
  )
  assert.equal(
    getTierForWeek({ tier: TIER.FREE, isFreeFull: false }),
    TIER.FREE
  )
  assert.equal(
    getTierForWeek({ tier: TIER.PREMIUM, isFreeFull: false }),
    TIER.PREMIUM
  )
})

test("going back to Free is refused only for a full week without a credit", () => {
  const free = { tier: TIER.FREE }
  assert.equal(needsPaidPlan({ ...free, isFreeFull: true }), true)
  assert.equal(needsPaidPlan({ ...free, isFreeFull: false }), false)
  assert.equal(
    needsPaidPlan({ ...free, creditTier: TIER.PREMIUM, isFreeFull: true }),
    false
  )
})

test("only the selected week decides whether the free button is off", () => {
  const weeks = [
    { isoYear: 2026, isoWeek: 53, isFreeFull: true },
    { isoYear: 2027, isoWeek: 1, isFreeFull: false },
  ]
  assert.equal(isFreeWeekFull(weeks, week(2026, 53)), true)
  assert.equal(isFreeWeekFull(weeks, week(2027, 1)), false)
  assert.equal(isFreeWeekFull(weeks, null), false)
  assert.equal(isFreeWeekFull(undefined, week(2026, 53)), false)
})

test("bookable weeks start next Monday and end with the picker's last week", () => {
  assert.equal(isBookableWeek(week(2026, 52), NOW), false)
  assert.equal(isBookableWeek(week(2026, 53), NOW), true)
  assert.equal(isBookableWeek(week(2027, 7), NOW), true)
  assert.equal(isBookableWeek(week(2027, 8), NOW), false)
  assert.equal(isBookableWeek(null, NOW), false)
})

test("paying moves a parked listing to the week the buyer wanted", () => {
  assert.deepEqual(
    getPaymentWeek({
      wanted: week(2027, 1),
      listing: listing(2027, 5),
      now: NOW,
    }),
    { week: week(2027, 1), reason: "moves" }
  )
  assert.deepEqual(
    getPaymentWeek({
      wanted: week(2027, 1),
      listing: listing(2027, 1),
      now: NOW,
    }),
    { week: week(2027, 1), reason: "keeps" }
  )
})

test("a wanted week that has started becomes the next upcoming week", () => {
  const next = week(2026, 53)
  assert.deepEqual(
    getPaymentWeek({
      wanted: week(2026, 52),
      listing: listing(2027, 5),
      now: NOW,
    }),
    { week: next, reason: "started" }
  )
  assert.deepEqual(getPaymentWeek({ listing: listing(2026, 51), now: NOW }), {
    week: next,
    reason: "started",
  })
})

test("without a wanted week the listing keeps its own, and a live one is never moved", () => {
  assert.deepEqual(getPaymentWeek({ listing: listing(2027, 3), now: NOW }), {
    week: week(2027, 3),
    reason: "keeps",
  })
  assert.deepEqual(
    getPaymentWeek({
      wanted: week(2027, 3),
      listing: listing(2026, 52, "approved"),
      now: NOW,
    }),
    { week: null, reason: "live" }
  )
})

test("a saved week too far ahead for checkout is offered as the next upcoming one", () => {
  assert.deepEqual(
    getPaidLaunchWeek({ saved: week(2027, 20), now: NOW }),
    week(2026, 53)
  )
  assert.equal(
    getPaymentWeek({ listing: listing(2027, 20), now: NOW }).reason,
    "moves"
  )
})

test("the browser and the server agree on which listings are live", () => {
  const current = getCurrentWeek()
  for (const status of ["pending", "approved", "rejected"]) {
    for (const delta of [-1, 0, 1]) {
      const { year, week: isoWeek } = shiftWeek(
        current.year,
        current.week,
        delta
      )
      const item = listing(year, isoWeek, status)
      assert.equal(isLiveListing(item), isPubliclyVisible(item))
    }
    const unbooked = { status, launchYear: null, launchWeek: null }
    assert.equal(isLiveListing(unbooked), isPubliclyVisible(unbooked))
  }
})

test("booking for a week closes on Sunday at 17:30 UTC, 11 PM in India", () => {
  const before = new Date("2026-12-27T17:29:59.999Z")
  const closed = new Date("2026-12-27T17:30:00.000Z")
  const next = week(2026, 53)
  assert.equal(isBookableWeek(next, before), true)
  assert.equal(isBookingClosed(next, before), false)
  for (const now of [closed, new Date("2026-12-27T18:15:00Z")]) {
    assert.equal(isBookableWeek(next, now), false)
    assert.equal(isBookingClosed(next, now), true)
    assert.equal(isBookableWeek(week(2027, 1), now), true)
    assert.equal(isBookableWeek(week(2027, 8), now), true)
  }
  assert.equal(
    isBookableWeek(week(2027, 1), new Date("2026-12-28T00:00:00Z")),
    true
  )
})

test("after booking closes, an upgrade keeps a booked week but an unpaid listing moves on", () => {
  const now = new Date("2026-12-27T18:15:00Z")
  const saved = listing(2026, 53)
  assert.deepEqual(getPaymentWeek({ listing: saved, now }), {
    week: week(2026, 53),
    reason: "keeps",
  })
  assert.deepEqual(
    getPaymentWeek({ listing: { ...saved, awaitingPayment: true }, now }).week,
    week(2027, 1)
  )
  assert.deepEqual(
    getPaymentWeek({ wanted: week(2026, 53), listing: listing(2027, 5), now })
      .week,
    week(2027, 1)
  )
})
