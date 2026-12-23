import assert from "node:assert/strict"
import test from "node:test"
import { SOONER_OFFER_MIN_LEAD_HOURS } from "@/constants/launches"
import { TIER } from "@/constants/plans"
import type { SubmitWeek } from "@/constants/routes"
import { getUpcomingLaunchWeeks } from "@/utils/iso-weeks"
import {
  getSoonerOffer,
  getSoonerWeeks,
  type OfferListing,
} from "@/utils/launches/sooner-offer"

// A Tuesday. The next Mondays start 2026-W53, 2027-W1, 2027-W2 and 2027-W3.
const NOW = new Date("2026-12-22T10:00:00Z")
const W53 = { year: 2026, week: 53 }
const W1 = { year: 2027, week: 1 }
const W2 = { year: 2027, week: 2 }
const W3 = { year: 2027, week: 3 }

const listing: OfferListing = {
  tier: "free",
  status: "pending",
  isDeleted: false,
  launchYear: W3.year,
  launchWeek: W3.week,
}

const weeksWithFull = (full: SubmitWeek[], now = NOW) =>
  getUpcomingLaunchWeeks(now).map(({ isoYear, isoWeek }) => ({
    isoYear,
    isoWeek,
    isFreeFull: full.some((w) => w.year === isoYear && w.week === isoWeek),
  }))

const offer = (
  overrides: Partial<OfferListing> = {},
  full: SubmitWeek[] = [W53, W1, W2],
  now = NOW
) =>
  getSoonerOffer({
    listing: { ...listing, ...overrides },
    weeks: weeksWithFull(full, now),
    now,
  })

test("offers the earliest full week before the booked one, pending or approved", () => {
  assert.deepEqual(offer(), W53)
  assert.deepEqual(offer({ status: "approved" }), W53)
  assert.deepEqual(offer({}, [W2, W1]), W1)
})

for (const [reason, overrides] of [
  ["Premium", { tier: TIER.PREMIUM }],
  ["Premium+", { tier: TIER.PREMIUM_PLUS }],
  ["rejected", { status: "rejected" }],
  ["deleted", { isDeleted: true }],
  ["live", { status: "approved", launchYear: 2026, launchWeek: 52 }],
  ["long past its week", { status: "approved", launchYear: 2026, launchWeek: 40 }],
  ["without a week", { launchYear: null, launchWeek: null }],
] as const) {
  test(`a listing that is ${reason} gets no offer and needs no availability`, () => {
    assert.equal(offer(overrides), null)
    assert.deepEqual(getSoonerWeeks({ ...listing, ...overrides }, NOW), [])
  })
}

test("an earlier week with free spots is never the one offered", () => {
  assert.deepEqual(offer({}, [W1]), W1)
  assert.equal(offer({}, []), null)
})

test("a full week that isn't earlier than the booked one is no offer", () => {
  assert.equal(offer({ launchYear: 2026, launchWeek: 53 }), null)
  assert.equal(offer({ launchYear: 2027, launchWeek: 1 }, [W1, W2, W3]), null)
})

test("unknown availability gives no offer", () => {
  assert.equal(getSoonerOffer({ listing, weeks: undefined, now: NOW }), null)
})

test("the week 53 to week 1 change keeps its order", () => {
  assert.deepEqual(offer({ launchYear: 2027, launchWeek: 1 }, [W53]), W53)
  assert.deepEqual(offer({}, [W1, W2]), W1)
})

test("a week starting in less than 48 hours is skipped for the next one", () => {
  const monday = Date.UTC(2026, 11, 28)
  const lead = SOONER_OFFER_MIN_LEAD_HOURS * 60 * 60 * 1000
  assert.equal(SOONER_OFFER_MIN_LEAD_HOURS, 48)
  assert.deepEqual(offer({}, [W53, W1], new Date(monday - lead)), W53)
  assert.deepEqual(offer({}, [W53, W1], new Date(monday - lead + 1)), W1)
  assert.equal(offer({}, [W53], new Date(monday - lead + 1)), null)
})

test("just before and after Monday 00:00 UTC", () => {
  const before = new Date("2027-01-03T23:59:59.999Z")
  const after = new Date("2027-01-04T00:00:00.000Z")
  assert.deepEqual(offer({}, [W1, W2], before), W2)
  assert.deepEqual(offer({}, [W1, W2], after), W2)

  const bookedForW1 = { status: "approved", launchYear: 2027, launchWeek: 1 }
  assert.equal(offer(bookedForW1, [W1, W2], before), null)
  assert.equal(offer(bookedForW1, [W1, W2], after), null)
})
