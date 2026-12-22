import assert from "node:assert/strict"
import test from "node:test"
import { getAllComparisons } from "@/constants/comparisons"
import { LAUNCHNESTS_FACTS } from "@/constants/comparisons/launchnests"
import {
  PRODUCT_HUNT_ALTERNATIVES_COUNT,
  PRODUCT_HUNT_ALTERNATIVES_DESCRIPTION,
  PRODUCT_HUNT_ALTERNATIVES_FAQS,
  PRODUCT_HUNT_ALTERNATIVES_LIST,
  PRODUCT_HUNT_ALTERNATIVES_TITLE,
  resolveProductHuntAlternatives,
} from "@/constants/comparisons/roundup"
import { SOLO_FOUNDER_LAUNCH_PLAN_GUIDE } from "@/constants/guides/solo-founder-launch-plan"
import { LAUNCH_DIRECTORIES } from "@/constants/launch-directories"
import {
  buildDecemberFreeSlotCallout,
  type DecemberSlotWeek,
} from "@/lib/launches/uneed-status"
import { SUBMISSION_FAQS, SUBMISSION_STEPS } from "@/constants/submit"
import { buildComparisonMetadata } from "@/utils/comparisons"
import { META_DESCRIPTION_MAX_CHARS, SERP_TITLE_MAX_CHARS } from "@/utils/seo"

const assertFitsSearchResult = (
  label: string,
  title: string,
  description: string
) => {
  assert.ok(
    title.length <= SERP_TITLE_MAX_CHARS,
    `${label} title is ${title.length} characters`
  )
  assert.ok(
    description.length <= META_DESCRIPTION_MAX_CHARS,
    `${label} description is ${description.length} characters`
  )
}

test("every comparison page title and description fits a search result", () => {
  const comparisons = getAllComparisons()
  assert.ok(comparisons.length >= 9)

  for (const comparison of comparisons) {
    const { title, description, openGraph, twitter, alternates } =
      buildComparisonMetadata(comparison)

    // Absolute titles skip the root " | LaunchNests" template, so this is the rendered title.
    assert.ok(title && typeof title === "object" && "absolute" in title)
    assert.ok(title.absolute && description)
    assertFitsSearchResult(comparison.slug, title.absolute, description)
    assert.equal(openGraph?.title, title.absolute)
    assert.equal(twitter?.title, title.absolute)
    assert.equal(alternates?.canonical, comparison.canonicalUrl)
  }
})

test("the Product Hunt alternatives page fits a search result and counts its own list", () => {
  assertFitsSearchResult(
    "producthunt-alternatives",
    PRODUCT_HUNT_ALTERNATIVES_TITLE,
    PRODUCT_HUNT_ALTERNATIVES_DESCRIPTION
  )
  assert.equal(
    PRODUCT_HUNT_ALTERNATIVES_COUNT,
    PRODUCT_HUNT_ALTERNATIVES_LIST.length
  )
  assert.equal(
    resolveProductHuntAlternatives().length,
    PRODUCT_HUNT_ALTERNATIVES_COUNT
  )
})

test("launch copy has no offers or pauses that end on 1 January 2027", () => {
  const copy = JSON.stringify([
    getAllComparisons(),
    PRODUCT_HUNT_ALTERNATIVES_LIST,
    PRODUCT_HUNT_ALTERNATIVES_FAQS,
    LAUNCH_DIRECTORIES,
  ])
  for (const expired of [
    /paused until/i,
    /until (Jan(uary)?|Dec(ember)?)\.? ?\d/i,
    /holiday ?(20|sale)/i,
    /reopens on/i,
  ]) {
    assert.doesNotMatch(copy, expired)
  }
})

test("Uneed December callout disappears once no December week can be booked", () => {
  const week = (
    isoWeek: number,
    startDate: string,
    freeSlotsRemaining: number
  ): DecemberSlotWeek => ({ isoWeek, startDate, freeSlotsRemaining })
  const lastDecemberWeek = week(53, "2026-12-28T00:00:00.000Z", 5)
  const januaryWeek = week(1, "2027-01-04T00:00:00.000Z", 25)
  const beforeLastWeek = new Date("2026-12-27T23:59:59Z")

  assert.match(
    buildDecemberFreeSlotCallout([lastDecemberWeek, januaryWeek], beforeLastWeek)
      ?.availability ?? "",
    /open free slots in week 53 \(week 53: 5 free slots left\)/
  )
  assert.match(
    buildDecemberFreeSlotCallout(
      [{ ...lastDecemberWeek, freeSlotsRemaining: 0 }, januaryWeek],
      beforeLastWeek
    )?.availability ?? "",
    /currently full/
  )
  assert.equal(buildDecemberFreeSlotCallout([januaryWeek], beforeLastWeek), null)

  for (const date of ["2026-12-28T00:00:00Z", "2026-12-31T23:59:59Z"]) {
    const now = new Date(date)
    assert.equal(buildDecemberFreeSlotCallout([januaryWeek], now), null)
    assert.equal(buildDecemberFreeSlotCallout(null, now), null)
  }
})

test("submit page copy leaves medals and winners to community votes", () => {
  const copy = JSON.stringify([SUBMISSION_STEPS, SUBMISSION_FAQS])
  assert.match(copy, /decided by community votes/)
  assert.match(copy, /paid launches are shown first with a Promoted label/)
  assert.doesNotMatch(copy, /ranked (directly |fairly )?by/i)
})

test("LaunchNests paid placement is never described as open-ended", () => {
  const copy = JSON.stringify([getAllComparisons(), SOLO_FOUNDER_LAUNCH_PLAN_GUIDE])
  assert.doesNotMatch(copy, /sticky|top placement|priority placement/i)
  assert.match(
    LAUNCHNESTS_FACTS.paidPlacement,
    /on the homepage in launch week and on the Tools, Products and category pages for 30 days from launch or upgrade/
  )
})
