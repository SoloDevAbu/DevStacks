import { collectRevalidatedTags } from "./helpers/revalidation"
import test from "node:test"
import assert from "node:assert/strict"
import { revalidateCatalog } from "@/lib/cache/revalidate"

const TOOL_CATEGORIES = "_N_T_/tools/category/[slug]/page"
const PRODUCT_CATEGORIES = "_N_T_/products/category/[slug]/page"

const getCategoryTags = async (
  change?: Parameters<typeof revalidateCatalog>[0]
) =>
  (await collectRevalidatedTags(() => revalidateCatalog(change))).filter(
    (tag) => tag.includes("/category/")
  )

test("a listing change refreshes the category pages of its own kind", async () => {
  assert.deepEqual(await getCategoryTags({ toolSlug: "docker" }), [
    TOOL_CATEGORIES,
  ])
  assert.deepEqual(await getCategoryTags({ productSlug: "acme" }), [
    PRODUCT_CATEGORIES,
  ])
  assert.deepEqual(await getCategoryTags({ blogSlug: "post" }), [])
  assert.deepEqual(await getCategoryTags(), [])
})
