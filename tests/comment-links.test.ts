import test from "node:test"
import assert from "node:assert/strict"
import { createCommentSchema } from "@/lib/validation/comment"
import { containsLink } from "@/utils/comments/contains-link"

const WITH_LINK = [
  "see https://example.com/a",
  "www.example.org",
  "try example.dev today",
  "EXAMPLE.COM",
]
const WITHOUT_LINK = ["Great tool, thanks!", "v2.0 is out", "e.g. this one"]

test("the comment box and the API agree on what counts as a link", () => {
  for (const body of WITH_LINK) {
    assert.equal(containsLink(body), true, body)
    assert.equal(createCommentSchema.safeParse({ body }).success, false, body)
  }
  for (const body of WITHOUT_LINK) {
    assert.equal(containsLink(body), false, body)
    assert.equal(createCommentSchema.safeParse({ body }).success, true, body)
  }
})
