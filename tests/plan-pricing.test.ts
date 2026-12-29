import test, { afterEach, mock } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { execFileSync } from "node:child_process"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { NextRequest } from "next/server"
import {
  AppRouterContext,
  type AppRouterInstance,
} from "next/dist/shared/lib/app-router-context.shared-runtime"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { AuthModalProvider } from "@/components/auth/auth-modal-provider"
import { installFakeDb } from "./helpers/fake-db"
import { metadata as pricingMetadata } from "@/app/pricing/page"
import { GET as getPricingMarkdown } from "@/app/pricing.md/route"
import { GET as getRefundMarkdown } from "@/app/refund.md/route"
import { PricingTiersSection } from "@/components/pricing/pricing-tiers-section"
import { STORY_WORDS } from "@/constants/blog"
import {
  LISTING_REFUND_NOTE,
  LISTING_REFUND_RULE,
} from "@/constants/listing-refund"
import { PLANS, TIER, getPlanDodoProductId } from "@/constants/plans"
import {
  ALL_REFUND_ITEMS,
  REFUND_CATEGORIES,
  REFUND_LAST_UPDATED,
  REFUND_SUMMARY,
  REFUND_UPDATED_ON,
} from "@/constants/refund"
import { getPaymentProblem } from "@/lib/payments/verify-webhook-payment"

const NEW_VARIABLE = "DODO_PRODUCT_PREMIUM_PLUS_LISTING_29"
const OLD_VARIABLE = "DODO_PRODUCT_PREMIUM_PLUS_LISTING"
const PREMIUM_VARIABLE = "DODO_PRODUCT_PREMIUM_LISTING"
const OLD_PRICE = /\$19(?![\d.])/
const UNKEPT_PROMISES = /priority support|AI indexing priority|AI launch review|shimmer|top sticky/i

const setProducts = (products: Record<string, string | undefined>) => {
  for (const name of [NEW_VARIABLE, OLD_VARIABLE, PREMIUM_VARIABLE]) {
    const value = products[name]
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
}
afterEach(() => {
  setProducts({})
  mock.restoreAll()
})

test("the price on show is the amount charged, for every plan", () => {
  for (const { price, priceInCents } of Object.values(PLANS)) {
    assert.equal(price, `$${priceInCents / 100}`)
  }
  assert.equal(PLANS[TIER.PREMIUM].priceInCents, 1500)
  assert.equal(PLANS[TIER.PREMIUM_PLUS].priceInCents, 2900)
  assert.equal(PLANS[TIER.PREMIUM_PLUS].price, "$29")
})

test("Premium+ uses the $29 product and never falls back to the old one", () => {
  setProducts({ [OLD_VARIABLE]: "prod_old", [PREMIUM_VARIABLE]: "prod_premium" })
  assert.equal(getPlanDodoProductId(TIER.PREMIUM_PLUS), undefined)
  assert.equal(getPlanDodoProductId(TIER.PREMIUM), "prod_premium")

  setProducts({ [OLD_VARIABLE]: "prod_old", [NEW_VARIABLE]: "prod_29" })
  assert.equal(getPlanDodoProductId(TIER.PREMIUM_PLUS), "prod_29")

  const files = execFileSync("git", ["ls-files", "app", "components", "constants", "db", "hooks", "lib", "utils", "scripts"])
    .toString()
    .split("\n")
    .filter((path) => /\.tsx?$/.test(path))
  const oldVariable = new RegExp(`${OLD_VARIABLE}(?!_29)`)
  assert.deepEqual(files.filter((path) => oldVariable.test(readFileSync(path, "utf8"))), [])
})

test("without the $29 product, Premium+ checkout stops before a payment exists", async () => {
  setProducts({ [OLD_VARIABLE]: "prod_old", [PREMIUM_VARIABLE]: "prod_premium" })
  Object.assign(process.env, {
    BETTER_AUTH_SECRET: "test-only-secret-that-is-long-enough-000",
    BETTER_AUTH_URL: "http://localhost:3000",
    DODO_PAYMENTS_API_KEY: "test-only",
  })
  const queries = installFakeDb()
  const provider = mock.method(globalThis, "fetch", async () => {
    throw new Error("No request may leave this test")
  })
  const errors = mock.method(console, "error", () => undefined)
  const { auth } = await import("@/lib/auth")
  mock.method(auth.api, "getSession", async () => ({
    user: { id: "user", email: "maker@example.test", name: "Maker" },
  }))
  const { POST } = await import("@/app/api/checkout/route")

  const response = await POST(
    new NextRequest("http://localhost:3000/api/checkout", {
      method: "POST",
      body: JSON.stringify({ paymentType: "listing", tier: TIER.PREMIUM_PLUS }),
    })
  )

  assert.equal(response.status, 503)
  assert.match((await response.json()).error, /Premium\+ can't be bought right now\. You have not been charged/)
  assert.match(String(errors.mock.calls[0]?.arguments[0]), /Missing Dodo Product ID.*premium\+/)
  assert.equal(provider.mock.callCount(), 0)
  assert.deepEqual(queries.filter(({ sql }) => /"payments"/.test(sql)), [])
})

const oldCheckout = {
  paymentType: "listing" as const,
  tier: TIER.PREMIUM_PLUS,
  amount: 1900,
  currency: "USD",
  dodoCheckoutSessionId: "sess_old",
}
const oldCharge = {
  checkout_session_id: "sess_old",
  total_amount: 1900,
  currency: "USD",
  product_cart: [{ product_id: "prod_old" }],
}

test("a $19 checkout opened before the switch is still accepted", () => {
  setProducts({ [NEW_VARIABLE]: "prod_29" })
  const named = JSON.stringify({ dodoProductId: "prod_old" })
  assert.equal(getPaymentProblem(oldCharge, { ...oldCheckout, metadata: named }), null)
  // Checkouts opened before the product was stored on the payment.
  assert.equal(getPaymentProblem(oldCharge, { ...oldCheckout, metadata: "{}" }), null)
})

test("the old price does not open a way to pay less", () => {
  setProducts({ [NEW_VARIABLE]: "prod_29" })
  const unnamed = { ...oldCheckout, metadata: "{}" }
  assert.match(getPaymentProblem({ ...oldCharge, checkout_session_id: "sess_other" }, unnamed) ?? "", /expected product/)
  assert.match(getPaymentProblem({ ...oldCharge, total_amount: 1500 }, unnamed) ?? "", /expected 1900, got 1500/)

  const today = {
    ...oldCheckout,
    amount: PLANS[TIER.PREMIUM_PLUS].priceInCents,
    metadata: JSON.stringify({ dodoProductId: "prod_29" }),
  }
  assert.match(getPaymentProblem(oldCharge, today) ?? "", /expected product prod_29, got prod_old/)
  assert.match(
    getPaymentProblem({ ...oldCharge, product_cart: [{ product_id: "prod_29" }] }, today) ?? "",
    /expected 2900, got 1900/
  )
})

const readLlmsTxt = () => {
  const source = readFileSync("app/llms.txt/route.ts", "utf8")
  return source.slice(source.indexOf("const content"), source.indexOf("## Core pages"))
}

test("the pricing page and its Markdown copy show $29 and none of the old promises", async () => {
  const section = createElement(AuthModalProvider, null, createElement(PricingTiersSection))
  const page = renderToStaticMarkup(
    createElement(
      AppRouterContext.Provider,
      { value: {} as AppRouterInstance },
      createElement(QueryClientProvider, { client: new QueryClient() }, section)
    )
  )
  const markdown = await (await getPricingMarkdown()).text()
  const meta = `${JSON.stringify(pricingMetadata.title)} ${pricingMetadata.description}`

  for (const text of [page, markdown, meta]) {
    assert.ok(text.includes("$29"), text.slice(0, 200))
    assert.doesNotMatch(text, OLD_PRICE)
    assert.doesNotMatch(text, UNKEPT_PROMISES)
  }
  for (const text of [page, markdown]) {
    assert.ok(text.includes(`about ${STORY_WORDS.STANDARD} words`))
    assert.match(text, /1,200 words or more, written with AI and reviewed by our team before it is published/)
  }
  assert.ok(page.includes(LISTING_REFUND_NOTE.replaceAll("'", "&#x27;")))
  assert.ok(page.includes('href="/refund"'))
  assert.ok(markdown.includes(LISTING_REFUND_RULE))
  assert.ok((pricingMetadata.description ?? "").length <= 155)
})

test("llms.txt takes every price and plan promise from the plans", () => {
  const plans = readLlmsTxt()
  assert.doesNotMatch(plans, /\$(15|19|29)\b/)
  assert.doesNotMatch(plans, UNKEPT_PROMISES)
  assert.equal(plans.match(/describePlan\(PREMIUM_PLUS\)/g)?.length, 2)
})

test("the refund policy states one rule, one date and no unfilled placeholder", async () => {
  const markdown = await getRefundMarkdown().text()
  const page = [REFUND_SUMMARY, ...REFUND_CATEGORIES.map(({ description }) => description)]
    .concat(ALL_REFUND_ITEMS.flatMap(({ title, content, bulletPoints = [] }) => [title, content, ...bulletPoints]))
    .join("\n")

  for (const text of [page, markdown]) {
    assert.ok(!text.includes("${"))
    assert.ok(text.includes(LISTING_REFUND_RULE))
    assert.doesNotMatch(text, /completely free|strictly limited to optional/i)
    assert.match(text, /Statutory Consumer Rights/)
  }
  assert.ok(markdown.includes(`updated: "${REFUND_UPDATED_ON}"`))
  assert.equal(new Date(`${REFUND_LAST_UPDATED} UTC`).toISOString().slice(0, 10), REFUND_UPDATED_ON)
  assert.deepEqual(ALL_REFUND_ITEMS.map(({ number }) => number), ALL_REFUND_ITEMS.map((_, index) => index + 1))
  assert.match(LISTING_REFUND_RULE, /no refund.*duplicate charges.*reject.*minus any GST/)
  assert.doesNotMatch(page + markdown, /before (your|the) launch goes live|for any reason/)
})
