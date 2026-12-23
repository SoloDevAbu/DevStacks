import assert from "node:assert/strict"
import test from "node:test"
import { updateProductSchema } from "@/lib/validation/product"
import { updateToolSchema } from "@/lib/validation/tool"

const SCHEMAS = { product: updateProductSchema, tool: updateToolSchema }

for (const [type, schema] of Object.entries(SCHEMAS)) {
  test(`a ${type} update keeps only the fields it was sent`, () => {
    assert.deepEqual(schema.parse({ metaTitle: "x" }), { metaTitle: "x" })
    assert.deepEqual(schema.parse({}), {})
  })

  test(`a ${type} update can still clear a field on purpose`, () => {
    const cleared = { tags: [], platforms: [], images: [], faqs: [] }
    assert.deepEqual(schema.parse(cleared), cleared)
    assert.deepEqual(schema.parse({ faqs: null }), { faqs: [] })
    assert.deepEqual(schema.parse({ tags: "a, b", pricing: "Paid" }), {
      tags: ["a", "b"],
      pricing: "Paid",
    })
  })
}
