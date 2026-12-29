import test from "node:test"
import assert from "node:assert/strict"
import { STORY_LINKS_SPONSORED_FROM } from "@/constants/blog"
import { PAID_TIERS, PLANS } from "@/constants/plans"
import { getStoryLinkRel } from "@/utils/blog/story-links"
import { LISTING_LINK_REL } from "@/utils/urls"

test("the listing link is followed", () => {
  assert.doesNotMatch(LISTING_LINK_REL, /nofollow|ugc|sponsored/)
})

test("no paid plan sells a link", () => {
  for (const tier of PAID_TIERS) {
    const { features, highlights, tagline } = PLANS[tier]
    for (const text of [...features, ...highlights, tagline]) {
      assert.doesNotMatch(text, /follow|backlink/i)
    }
  }
})

test("only stories created from the cutoff mark their links as sponsored", () => {
  const before = new Date(STORY_LINKS_SPONSORED_FROM.getTime() - 1)
  assert.equal(getStoryLinkRel(before), LISTING_LINK_REL)
  assert.match(getStoryLinkRel(STORY_LINKS_SPONSORED_FROM), /sponsored/)
})
