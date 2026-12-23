import { collectRevalidatedTags } from "./helpers/revalidation"
import test from "node:test"
import assert from "node:assert/strict"
import {
  getProductBySlug,
  getProductLaunchTargetBySlug,
} from "@/db/queries/products/get"
import {
  getToolBySlug,
  getToolLaunchTargetBySlug,
} from "@/db/queries/tools/get"
import { BADGE_CHECK_OUTCOME } from "@/constants/badges"
import { findBadgeLink } from "@/lib/badges/check-link"
import { revalidateBadgeListing } from "@/lib/badges/recheck-badges"
import { revalidateCatalog, revalidateVote } from "@/lib/cache/revalidate"
import { createMarkdownResponse } from "@/lib/seo/markdown-twins"
import { encodePath } from "@/utils/urls"
import { ROUTES } from "@/constants/routes"
import { installFakeDb } from "./helpers/fake-db"

const RAW_SLUG = "超稳api-stable-api-a79f59"
const ENCODED_SLUG = "%E8%B6%85%E7%A8%B3api-stable-api-a79f59"

test("listing lookups find the stored slug from a percent-encoded one", async () => {
  const lookups = [
    getToolBySlug,
    getToolLaunchTargetBySlug,
    getProductBySlug,
    getProductLaunchTargetBySlug,
  ]

  for (const lookup of lookups) {
    const queries = installFakeDb()
    await lookup(ENCODED_SLUG)
    assert.ok(queries[0].params.includes(RAW_SLUG))
  }
})

test("listing lookups accept composed and decomposed Hangul", async () => {
  const composed = "한글-tool".normalize("NFC")
  const queries = installFakeDb()
  await getToolBySlug(encodeURIComponent(composed))

  assert.ok(queries[0].params.includes(composed))
  assert.ok(queries[0].params.includes(composed.normalize("NFD")))
})

test("encodePath encodes once and leaves ASCII paths alone", () => {
  const encoded = `/tools/${ENCODED_SLUG}`

  assert.equal(encodePath(`/tools/${RAW_SLUG}`), encoded)
  assert.equal(encodePath(encoded), encoded)
  assert.equal(encodePath("/tools/docker"), "/tools/docker")
  assert.equal(encodePath("/tools/100%"), "/tools/100%25")
})

test("listing changes expire both the encoded and the raw path Next may tag a page with", async () => {
  for (const slug of [RAW_SLUG, ENCODED_SLUG]) {
    const tags = await collectRevalidatedTags(() => {
      revalidateCatalog({ toolSlug: slug, productSlug: slug })
    })
    ;["tools", "products", "built-with", "alternatives"].forEach((section) =>
      [ENCODED_SLUG, RAW_SLUG].forEach((form) =>
        assert.equal(
          tags.filter((tag) => tag === `_N_T_/${section}/${form}`).length,
          1,
          `${section}/${form}`
        )
      )
    )
  }

  const voteTags = await collectRevalidatedTags(() =>
    revalidateVote({ toolSlug: RAW_SLUG, productSlug: "plain" })
  )
  assert.deepEqual(voteTags, [
    "_N_T_/products/plain",
    `_N_T_/tools/${ENCODED_SLUG}`,
    `_N_T_/tools/${RAW_SLUG}`,
  ])

  const badgeTags = await collectRevalidatedTags(() =>
    revalidateBadgeListing({ itemKind: "product", slug: RAW_SLUG })
  )
  assert.deepEqual(badgeTags, [
    `_N_T_/products/${ENCODED_SLUG}`,
    `_N_T_/products/${RAW_SLUG}`,
  ])
})

test("badge links to a non-English listing count in raw and encoded form", () => {
  const listingPath = ROUTES.TOOL(RAW_SLUG)
  const check = (slug: string) =>
    findBadgeLink(
      `<a href="https://www.launchnests.com/tools/${slug}/">LaunchNests</a>`,
      new URL("https://maker.example"),
      listingPath
    )

  assert.equal(check(RAW_SLUG), BADGE_CHECK_OUTCOME.ACTIVE)
  assert.equal(check(ENCODED_SLUG), BADGE_CHECK_OUTCOME.ACTIVE)
  assert.equal(check("another-tool"), BADGE_CHECK_OUTCOME.MISSING)
})

test("listing routes stay unencoded for badge checks and emails", () => {
  assert.equal(ROUTES.TOOL(RAW_SLUG), `/tools/${RAW_SLUG}`)
  assert.equal(ROUTES.PRODUCT(RAW_SLUG), `/products/${RAW_SLUG}`)
})

test("markdown versions of non-English listings carry an encoded location header", () => {
  const encoded = `https://www.launchnests.com/tools/${ENCODED_SLUG}`
  const raw = `https://www.launchnests.com/tools/${RAW_SLUG}`

  ;[raw, encoded].forEach((url) =>
    assert.equal(
      createMarkdownResponse("# Tool", url).headers.get("content-location"),
      encoded
    )
  )
})
