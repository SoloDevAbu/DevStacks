import test from "node:test"
import assert from "node:assert/strict"
import { NextRequest } from "next/server"

test("the webhook loads without its secret, refuses requests until it is set, then recovers", async () => {
  // Set to empty, not deleted, so a developer's .env can't fill it in.
  process.env.DODO_PAYMENTS_WEBHOOK_SECRET = ""
  // The Dodo adapter's ES module bundle reads __dirname, which Node defines only for CommonJS.
  Object.assign(globalThis, { __dirname: "." })
  const { POST } = await import("@/app/api/webhook/dodo-payments/route")
  const send = () =>
    POST(
      new NextRequest("http://localhost/api/webhook/dodo-payments", {
        method: "POST",
        body: "{}",
        headers: {
          "webhook-id": "msg_1",
          "webhook-timestamp": String(Math.floor(Date.now() / 1000)),
          "webhook-signature": "v1,invalid",
        },
      })
    )

  await assert.rejects(send, /DODO_PAYMENTS_WEBHOOK_SECRET is not configured/)
  await assert.rejects(send, /DODO_PAYMENTS_WEBHOOK_SECRET is not configured/)

  process.env.DODO_PAYMENTS_WEBHOOK_SECRET = `whsec_${Buffer.from("test-only").toString("base64")}`
  assert.equal((await send()).status, 401)
})
