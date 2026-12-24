import test from "node:test"
import assert from "node:assert/strict"
import { REFUND_DUE_KIND } from "@/constants/payments"
import { parseRequestedWeek } from "@/utils/payments/requested-week"
import {
  parseRefundsDue,
  withRefundClosed,
  withRefundDue,
} from "@/utils/payments/refunds-due"

const due = (chargeId: string) => ({ chargeId, kind: REFUND_DUE_KIND.REFUND, reason: "why" })

test("refund notes leave the rest of the metadata alone and can't come back once closed", () => {
  const requestedWeek = { year: 2027, week: 3 }
  const before = JSON.stringify({ requestedWeek })
  const noted = withRefundDue(withRefundDue(before, due("a"))!, due("b"))!
  assert.deepEqual(parseRefundsDue(noted), [due("a"), due("b")])
  assert.deepEqual(parseRequestedWeek(noted), requestedWeek)

  const closed = withRefundClosed(withRefundClosed(noted, "a")!, "b")!
  assert.deepEqual(parseRefundsDue(closed), [])
  assert.ok(!closed.includes("refundsDue"))
  assert.deepEqual(parseRequestedWeek(closed), requestedWeek)
  assert.equal(withRefundDue(closed, due("a")), null)
  assert.equal(withRefundClosed(closed, "a"), null)
})

test("missing or broken metadata still takes a note", () => {
  for (const metadata of [null, "", "not json", "[]", '{"refundsDue":"x"}']) {
    assert.deepEqual(parseRefundsDue(metadata), [])
    assert.deepEqual(parseRefundsDue(withRefundDue(metadata, due("a"))), [due("a")])
  }
})
