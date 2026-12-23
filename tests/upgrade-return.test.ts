import assert from "node:assert/strict"
import test from "node:test"
import { getUpgradeReturnNotice } from "@/utils/dashboard/upgrade-return"

const AFTER_UPGRADE = "Then the badge shows."
const read = (query: string) =>
  getUpgradeReturnNotice(new URLSearchParams(query), AFTER_UPGRADE)

test("a successful payment is received, and the plan waits for confirmation", () => {
  const notice = read("upgraded=true&id=1&payment_id=pay_1&status=succeeded")
  assert.equal(notice?.type, "success")
  assert.equal(notice?.title, "Payment received")
  assert.match(notice?.description ?? "", /once we confirm the payment\. Then the badge shows\.$/)
})

test("an unconfirmed payment warns against paying again", () => {
  for (const query of [
    "upgraded=true&id=1&payment_id=pay_1&status=processing",
    "upgraded=true&id=1&payment_id=pay_1",
  ]) {
    const notice = read(query)
    assert.equal(notice?.type, "info", query)
    assert.match(notice?.description ?? "", /don't pay again/, query)
  }
})

test("a failed or cancelled payment, or a return without a status, says nothing", () => {
  for (const query of [
    "upgraded=true&id=1&payment_id=pay_1&status=failed",
    "upgraded=true&id=1&payment_id=pay_1&error=declined",
    "upgraded=true&id=1&payment_id=pay_1&status=cancelled",
    "upgraded=true&id=1&status=cancelled",
    "upgraded=true&id=1",
    "payment_id=pay_1&status=succeeded",
  ]) {
    assert.equal(read(query), null, query)
  }
})
