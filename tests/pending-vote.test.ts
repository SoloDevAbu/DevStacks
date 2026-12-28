import { beforeEach, test } from "node:test"
import assert from "node:assert/strict"
import { ITEM_KIND } from "@/constants/items"
import { PENDING_VOTE_TTL_MS, VOTE_PLACE } from "@/constants/votes"
import { savePendingVote, takePendingVote } from "@/utils/votes/pending-vote"
import { applyVote } from "@/utils/votes/vote-config"

const store = new Map<string, string>()
const vote = {
  kind: ITEM_KIND.PRODUCT,
  slug: "acme",
  place: VOTE_PLACE.LIST,
}

beforeEach(() => {
  store.clear()
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    },
  })
})

test("an upvote clicked before signing in is returned once", () => {
  savePendingVote(vote)
  assert.deepEqual(takePendingVote(), vote)
  assert.equal(takePendingVote(), null)
})

test("an old pending upvote is dropped", () => {
  savePendingVote(vote, 0)
  assert.equal(takePendingVote(PENDING_VOTE_TTL_MS + 1), null)
  assert.equal(store.size, 0)
})

test("blocked storage does not break signing in", () => {
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    get: () => {
      throw new Error("blocked")
    },
  })
  savePendingVote(vote)
  assert.equal(takePendingVote(), null)
})

test("a vote changes only its own kind of listing", () => {
  const interactions = {
    upvotedToolSlugs: ["acme"],
    toolUpvoteCounts: { acme: 4 },
    bookmarkedToolIds: [],
    bookmarkedToolSlugs: [],
    likedProductSlugs: [],
    productLikeCounts: {},
    bookmarkedProductIds: [],
    bookmarkedProductSlugs: [],
  }
  const voted = applyVote(interactions, ITEM_KIND.PRODUCT, "acme", {
    voted: true,
    count: 1,
  })
  assert.deepEqual(voted.likedProductSlugs, ["acme"])
  assert.deepEqual(voted.productLikeCounts, { acme: 1 })
  assert.deepEqual(voted.toolUpvoteCounts, { acme: 4 })

  const removed = applyVote(voted, ITEM_KIND.PRODUCT, "acme", {
    voted: false,
    count: 0,
  })
  assert.deepEqual(removed.likedProductSlugs, [])
  assert.deepEqual(removed.upvotedToolSlugs, ["acme"])
})
