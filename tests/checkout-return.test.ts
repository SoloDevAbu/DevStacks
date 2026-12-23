import assert from "node:assert/strict"
import test from "node:test"
import {
  getCheckoutReturnStatus,
  isPaymentUnconfirmed,
} from "@/utils/checkout-status"

const read = (query: string) => {
  const params = new URLSearchParams(query)
  return {
    status: getCheckoutReturnStatus(params),
    isUnconfirmed: isPaymentUnconfirmed(params),
  }
}

test("a payment without a final status is waited for, not charged again", () => {
  for (const query of [
    "payment_id=pay_1&status=processing",
    "payment_id=pay_1&status=requires_customer_action",
    "payment_id=pay_1",
  ]) {
    assert.deepEqual(read(query), { status: null, isUnconfirmed: true }, query)
  }
})

test("a final status, or a return without a payment, is not waited for", () => {
  assert.equal(read("payment_id=pay_1&status=succeeded").isUnconfirmed, false)
  assert.equal(read("payment_id=pay_1&status=failed").isUnconfirmed, false)
  assert.equal(read("payment_id=pay_1&status=cancelled").isUnconfirmed, false)
  assert.equal(read("payment_id=pay_1&error=declined").isUnconfirmed, false)
  assert.equal(read("launched=item-1").isUnconfirmed, false)
})
