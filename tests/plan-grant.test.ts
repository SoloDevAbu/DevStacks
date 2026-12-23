import test from "node:test"
import assert from "node:assert/strict"
import { TIER, type Tier } from "@/constants/plans"
import { parseRefundsDue, withRefundDue } from "@/utils/payments/refunds-due"
import {
  NO_PLAN_GRANTED,
  findTierAfterRefund,
  findUnpaidTier,
  parsePlanGrant,
  withPlanGrant,
} from "@/utils/payments/plan-grant"

const paid = (tier: Tier, unpaidTier: Tier = TIER.FREE) => ({
  tier,
  metadata: withPlanGrant(null, { granted: true, unpaidTier }),
})
const unused = (tier: Tier) => ({ tier, metadata: withPlanGrant(null, NO_PLAN_GRANTED) })
const legacy = (tier: Tier) => ({ tier, metadata: null })
const { FREE, PREMIUM, PREMIUM_PLUS } = TIER

test("a plan no payment explains is the listing's own, and later payments remember it", () => {
  assert.equal(findUnpaidTier(FREE, []), FREE)
  assert.equal(findUnpaidTier(PREMIUM, []), PREMIUM)
  assert.equal(findUnpaidTier(PREMIUM, [paid(PREMIUM)]), FREE)
  assert.equal(findUnpaidTier(PREMIUM, [unused(PREMIUM)]), PREMIUM)
  assert.equal(findUnpaidTier(PREMIUM_PLUS, [paid(PREMIUM_PLUS, PREMIUM)]), PREMIUM)
})

test("a refund takes back only what its payment gave", () => {
  assert.equal(findTierAfterRefund(PREMIUM, paid(PREMIUM), []), FREE)
  assert.equal(findTierAfterRefund(PREMIUM_PLUS, paid(PREMIUM_PLUS, PREMIUM), []), PREMIUM)
  assert.equal(findTierAfterRefund(PREMIUM_PLUS, paid(PREMIUM_PLUS), [paid(PREMIUM)]), PREMIUM)
  assert.equal(findTierAfterRefund(PREMIUM, paid(PREMIUM), [unused(PREMIUM)]), FREE)
  assert.equal(findTierAfterRefund(PREMIUM_PLUS, paid(PREMIUM), []), PREMIUM_PLUS)
})

test("payments settled before grants were recorded are refunded as they were", () => {
  assert.equal(findTierAfterRefund(PREMIUM, legacy(PREMIUM), []), FREE)
  assert.equal(findTierAfterRefund(PREMIUM_PLUS, legacy(PREMIUM_PLUS), [legacy(PREMIUM)]), PREMIUM)
})

test("a grant leaves the other notes in the metadata alone", () => {
  const due = { chargeId: "a", kind: "refund", reason: "why" } as const
  const metadata = withPlanGrant(withRefundDue('{"dodoProductId":"prod"}', due), NO_PLAN_GRANTED)
  assert.deepEqual(parseRefundsDue(metadata), [due])
  assert.equal(JSON.parse(metadata).dodoProductId, "prod")
  assert.deepEqual(parsePlanGrant(metadata), NO_PLAN_GRANTED)
  assert.equal(parsePlanGrant("not json"), null)
})
