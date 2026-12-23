import assert from "node:assert/strict"
import test from "node:test"
import {
  getChangedMedia,
  mergeRestoredMedia,
  toEditedText,
} from "@/utils/dashboard/listing-edit"
import { canKeepPolling } from "@/utils/polling"

const FAQ = { question: "Is it open source?", answer: "Yes." }
const TYPED = { question: "Is there an API?", answer: "Yes, REST." }
const BLANK = { question: "", answer: "" }

test("a list is sent only when the maker changed it", () => {
  const saved = { images: ["a"], faqs: [FAQ] }
  assert.deepEqual(getChangedMedia(saved, saved), {})
  assert.deepEqual(
    getChangedMedia({ images: ["a"], faqs: [FAQ, BLANK] }, saved),
    {}
  )
  assert.deepEqual(getChangedMedia({ images: ["b"], faqs: [] }, saved), {
    images: ["b"],
    faqs: [],
  })
})

test("restored FAQs replace blank rows and follow typed ones", () => {
  const saved = { images: ["a"], faqs: [] }
  const restored = { faqs: [FAQ], images: ["a", "b"] }
  assert.deepEqual(
    mergeRestoredMedia({ images: ["a"], faqs: [BLANK] }, saved, restored),
    { images: ["a", "b"], faqs: [FAQ] }
  )
  assert.deepEqual(
    mergeRestoredMedia(
      { images: ["new"], faqs: [TYPED, BLANK] },
      saved,
      restored
    ),
    { images: ["new"], faqs: [TYPED, FAQ] }
  )
})

test("an emptied field is sent empty, one that was never filled in is left out", () => {
  assert.equal(toEditedText(" ", "https://discord.gg/old"), "")
  assert.equal(toEditedText("", null), undefined)
  assert.equal(toEditedText(" new ", "old"), "new")
})

test("polling ends after failed reads too, and at once when signed out", () => {
  const state = { dataUpdateCount: 1, errorUpdateCount: 1, error: null }
  assert.equal(canKeepPolling(state, 3), true)
  assert.equal(canKeepPolling({ ...state, errorUpdateCount: 2 }, 3), false)
  assert.equal(canKeepPolling({ ...state, error: { status: 500 } }, 3), true)
  assert.equal(canKeepPolling({ ...state, error: { status: 401 } }, 3), false)
})
