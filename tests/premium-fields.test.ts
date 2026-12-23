import assert from "node:assert/strict"
import test, { beforeEach } from "node:test"
import { PENDING_PREMIUM_STORAGE_PREFIX } from "@/constants/submit"
import {
  PREMIUM_FIELDS_MAX_RETRIES,
  PlanNotActiveError,
  getDroppedFields,
  getFieldsToRestore,
  savePremiumFields,
  shouldRetryPremiumFields,
} from "@/utils/submit/premium-fields"
import {
  clearPendingLaunch,
  dropStoredFields,
  readPendingLaunch,
  savePendingLaunch,
  type PendingLaunch,
} from "@/utils/submit/pending-launch"

const launch: PendingLaunch = {
  id: "item-1",
  slug: "item",
  type: "product",
  premiumFields: { metaTitle: "Title" },
}

const useMemoryStorage = () => {
  const store: Record<string, string> = {}
  const methods = {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => void (store[key] = value),
    removeItem: (key: string) => void delete store[key],
  }
  const localStorage = new Proxy(store, {
    get: (target, key: string) =>
      methods[key as keyof typeof methods] ?? target[key],
  })
  Object.defineProperty(globalThis, "localStorage", {
    value: localStorage,
    configurable: true,
  })
  return store
}

let store: Record<string, string>
beforeEach(() => {
  store = useMemoryStorage()
})

test("nothing is sent while the listing is still Free", async () => {
  let updates = 0
  const updateListing = async () => {
    updates += 1
    return { item: { tier: "free" }, revisionPending: false }
  }
  for (const listing of [{}, { tier: "free" }]) {
    await assert.rejects(
      savePremiumFields(launch, {
        getListing: async () => listing,
        updateListing,
      }),
      PlanNotActiveError
    )
  }
  assert.equal(updates, 0)
})

test("a 200 answer from a listing that is still Free does not count as saved", async () => {
  const getListing = async () => ({ tier: "premium" })
  await assert.rejects(
    savePremiumFields(launch, {
      getListing,
      updateListing: async () => ({
        item: { tier: "free" },
        revisionPending: false,
      }),
    }),
    PlanNotActiveError
  )
  await savePremiumFields(launch, {
    getListing,
    updateListing: async () => ({
      item: { tier: "premium" },
      revisionPending: false,
    }),
  })
})

test("waiting and network errors are retried, refused requests are not", () => {
  const waiting = new PlanNotActiveError()
  assert.equal(shouldRetryPremiumFields(0, waiting), true)
  assert.equal(
    shouldRetryPremiumFields(PREMIUM_FIELDS_MAX_RETRIES, waiting),
    false
  )
  assert.equal(shouldRetryPremiumFields(0, { status: undefined }), true)
  assert.equal(shouldRetryPremiumFields(0, { status: 429 }), true)
  assert.equal(shouldRetryPremiumFields(0, { status: 500 }), true)
  assert.equal(shouldRetryPremiumFields(0, { status: 401 }), false)
  assert.equal(shouldRetryPremiumFields(0, { status: 422 }), false)
})

test("the stored copy is kept until it is cleared", () => {
  savePendingLaunch(launch)
  const stored = readPendingLaunch(launch.id)
  assert.deepEqual(stored?.premiumFields, launch.premiumFields)
  clearPendingLaunch(launch.id)
  assert.equal(readPendingLaunch(launch.id), null)
})

test("copies older than a week are dropped, and other stored data is left alone", () => {
  const oldKey = `${PENDING_PREMIUM_STORAGE_PREFIX}old`
  const eightDaysAgo = Date.now() - 8 * 24 * 60 * 60 * 1000
  store[oldKey] = JSON.stringify({ ...launch, savedAt: eightDaysAgo })
  store[`${PENDING_PREMIUM_STORAGE_PREFIX}broken`] = "{"
  store.theme = "light"
  savePendingLaunch(launch)
  assert.deepEqual(Object.keys(store).sort(), [
    `${PENDING_PREMIUM_STORAGE_PREFIX}${launch.id}`,
    "theme",
  ])
})

const FAQ = { question: "Is it open source?", answer: "Yes." }

test("only filled-in fields that a free save drops are stored", () => {
  const blank = { faqs: [], images: ["a"], metaTitle: "", keywords: "  " }
  assert.equal(getDroppedFields(blank), null)
  assert.deepEqual(
    getDroppedFields({ ...blank, metaTitle: "Title", images: ["a", "b"] }),
    { metaTitle: "Title", images: ["a", "b"] }
  )
})

test("a stored copy fills gaps and never replaces what the listing has", () => {
  const stored = {
    metaTitle: "Old title",
    keywords: "queues",
    faqs: [FAQ],
    images: ["a", "b"],
  }
  assert.deepEqual(getFieldsToRestore(stored, { images: ["a"] }), stored)
  assert.deepEqual(
    getFieldsToRestore(stored, {
      metaTitle: "New title",
      faqs: [{ ...FAQ, answer: "Not any more." }],
      images: ["replaced"],
    }),
    { keywords: "queues" }
  )
  assert.equal(getFieldsToRestore(stored, { images: [] }).images, undefined)
})

test("nothing is sent when the listing already has every stored field", async () => {
  await savePremiumFields(launch, {
    getListing: async () => ({ tier: "premium", metaTitle: "Newer" }),
    updateListing: async () => assert.fail("sent an update"),
  })
})

test("an edit drops only the fields it changed from the copy", () => {
  savePendingLaunch({
    ...launch,
    premiumFields: { metaTitle: "Title", faqs: [FAQ], images: ["a", "b"] },
  })
  const fields = () => readPendingLaunch(launch.id)?.premiumFields

  dropStoredFields(launch.id, ["tagline"])
  assert.deepEqual(Object.keys(fields() ?? {}).length, 3)
  dropStoredFields(launch.id, ["tagline", "faqs", "images"])
  assert.deepEqual(fields(), { metaTitle: "Title" })
  dropStoredFields(launch.id, ["metaTitle"])
  assert.equal(readPendingLaunch(launch.id), null)
})
