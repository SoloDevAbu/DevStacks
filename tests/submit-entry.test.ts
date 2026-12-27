import assert from "node:assert/strict"
import test from "node:test"
import { TIER, TIER_ORDER } from "@/constants/plans"
import { ROUTES } from "@/constants/routes"
import {
  getRestoredTier,
  getSubmitTier,
  parseTierParam,
} from "@/utils/submit/entry"
import { buildListingCheckout } from "@/utils/submit/listing-checkout"
import { getUpcomingLaunchWeeks } from "@/utils/iso-weeks"

const tierIn = (path: string) =>
  parseTierParam(new URL(path, "https://example.test").searchParams.get("tier"))

test("every plan survives the pricing link and the sign-in redirect", () => {
  for (const tier of TIER_ORDER) {
    assert.equal(tierIn(ROUTES.SUBMIT_ENTRY({ tier })), tier)
    assert.equal(
      tierIn(ROUTES.SUBMIT_ENTRY({ type: "tool", tier, resumeSchedule: true })),
      tier
    )
  }
  assert.equal(tierIn("/submit?tier=premium+"), TIER.PREMIUM_PLUS)
  assert.equal(tierIn("/submit?tier=gold"), null)
  assert.equal(tierIn("/submit"), null)
})

test("a fresh plan link beats an old draft, and a draft without a link keeps its plan", () => {
  const draft = { pickedTier: TIER.PREMIUM }
  assert.equal(
    getRestoredTier({ linkedTier: TIER.PREMIUM_PLUS, draft }),
    TIER.PREMIUM_PLUS
  )
  assert.equal(getRestoredTier({ linkedTier: TIER.FREE, draft }), TIER.FREE)
  assert.equal(getRestoredTier({ linkedTier: null, draft }), TIER.PREMIUM)
})

test("the maker's own pick comes first, then a credit, then the link", () => {
  const linkedTier = TIER.PREMIUM
  const creditTier = TIER.PREMIUM_PLUS
  assert.equal(
    getSubmitTier({ pickedTier: TIER.FREE, creditTier, linkedTier }),
    TIER.FREE
  )
  assert.equal(
    getSubmitTier({ pickedTier: null, creditTier, linkedTier }),
    TIER.PREMIUM_PLUS
  )
  assert.equal(getSubmitTier({ pickedTier: null, linkedTier }), TIER.PREMIUM)
  assert.equal(getSubmitTier({ pickedTier: null, linkedTier: null }), null)
})

test("Premium is selected by itself only when a free launch can't be booked", () => {
  const blocked = { isFreeBlocked: true, linkedTier: null }
  assert.equal(getSubmitTier({ ...blocked, pickedTier: null }), TIER.PREMIUM)
  assert.equal(
    getSubmitTier({ ...blocked, pickedTier: TIER.FREE }),
    TIER.PREMIUM
  )
  assert.equal(
    getSubmitTier({ ...blocked, pickedTier: TIER.PREMIUM_PLUS }),
    TIER.PREMIUM_PLUS
  )
  assert.equal(
    getSubmitTier({
      ...blocked,
      pickedTier: TIER.FREE,
      creditTier: TIER.PREMIUM,
    }),
    TIER.FREE
  )
})

test("an upgrade asks for its week and returns to the dashboard unless told otherwise", () => {
  const [next] = getUpcomingLaunchWeeks()
  const request = {
    tier: TIER.PREMIUM,
    itemType: "product" as const,
    itemId: "item-1",
    wantedWeek: { year: next.isoYear, week: next.isoWeek },
  }
  const checkout = buildListingCheckout({ ...request, returnToSubmit: false })
  assert.equal(checkout.launchWeek, next.isoWeek)
  assert.equal(checkout.launchYear, next.isoYear)
  assert.equal(checkout.returnToSubmit, false)
  assert.equal(buildListingCheckout(request).returnToSubmit, true)
})
