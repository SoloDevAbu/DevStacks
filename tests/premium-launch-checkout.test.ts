import assert from "node:assert/strict"
import test from "node:test"
import { TIER } from "@/constants/plans"
import { ROUTES } from "@/constants/routes"
import {
  getLaunchPaymentPath,
  getSubmitEntryUrl,
  getSubmitTier,
  isSelectedFreeWeekFull,
} from "@/utils/submit/checkout-flow"

const weeks = [
  { isoYear: 2026, isoWeek: 53, isFreeFull: true },
  { isoYear: 2027, isoWeek: 1, isFreeFull: false },
]

test("open week keeps the existing Free and pay-at-submit paths", () => {
  const full = isSelectedFreeWeekFull(weeks, 2027, 1)
  assert.equal(getLaunchPaymentPath("free", full), "submit-free")
  assert.equal(getLaunchPaymentPath("pay", full), "submit-then-pay")
})

test("full Free week offers paid credit checkout without a Free submission", () => {
  const full = isSelectedFreeWeekFull(weeks, 2026, 53)
  assert.equal(getLaunchPaymentPath("pay", full), "prepay-credit")
  assert.equal(getLaunchPaymentPath("free", full), "blocked")
  assert.equal(getLaunchPaymentPath("credit", full), "submit-credit")
})

test("missing availability is not treated as proof a selected week is full", () => {
  assert.equal(isSelectedFreeWeekFull(undefined, 2026, 53), false)
  assert.equal(isSelectedFreeWeekFull(weeks, 2027, 53), false)
})

test("Pricing and sign-in handoffs preserve Premium and Premium+, including the plus sign", () => {
  for (const tier of [TIER.PREMIUM, TIER.PREMIUM_PLUS]) {
    const entryUrl = new URL(getSubmitEntryUrl({ tier }), "http://localhost")
    assert.equal(entryUrl.pathname, "/submit")
    const selected = getSubmitTier(
      null,
      undefined,
      entryUrl.searchParams.get("tier")
    )
    assert.equal(selected, tier)
    const callback = new URL(
      getSubmitEntryUrl({ type: "tool", tier: selected, resumeSchedule: true }),
      entryUrl.origin
    )
    assert.equal(callback.searchParams.get("type"), "tool")
    assert.equal(callback.searchParams.get("resume"), "schedule")
    assert.equal(
      getSubmitTier(null, undefined, callback.searchParams.get("tier")),
      tier
    )
  }
})

test("a manual selection or verified credit wins over a URL tier", () => {
  assert.equal(getSubmitTier(TIER.FREE, undefined, TIER.PREMIUM), TIER.FREE)
  assert.equal(
    getSubmitTier(null, TIER.PREMIUM, TIER.PREMIUM_PLUS),
    TIER.PREMIUM
  )
  assert.equal(getSubmitTier(null, undefined, "unknown-tier"), TIER.FREE)
  assert.equal(getSubmitEntryUrl({ tier: "unknown-tier" }), "/submit")
})

test("prepaid return keeps the payment reference and the Premium+ tier", () => {
  const callback = new URL(
    ROUTES.SUBMIT_PREPAID_RETURN("fixture-payment", TIER.PREMIUM_PLUS),
    "http://localhost"
  )
  assert.equal(callback.pathname, "/submit")
  assert.equal(callback.searchParams.get("unlocked"), "true")
  assert.equal(callback.searchParams.get("payment_id"), "fixture-payment")
  assert.equal(callback.searchParams.get("tier"), TIER.PREMIUM_PLUS)
})
