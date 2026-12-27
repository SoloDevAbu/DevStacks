import test from "node:test"
import assert from "node:assert/strict"
import { FOOTER_COLUMNS } from "@/constants/footer-navigation"
import { GUIDE_SLUGS } from "@/constants/guides/slugs"
import { SIDEBAR_NAV } from "@/constants/navigation"
import { ROUTES } from "@/constants/routes"
import { getAllCategories } from "@/db/queries/categories/list"
import { getMainCategoryPath } from "@/utils/urls"
import { installFakeDb } from "./helpers/fake-db"

test("a category used by products and tools is listed once with both counts", async () => {
  installFakeDb(({ sql }) =>
    sql.includes('inner join "tools"')
      ? [
          ["1", "AI", "ai", 2],
          ["2", "Coding", "coding", 4],
        ]
      : [
          ["1", "AI", "ai", 7],
          ["3", "SEO", "seo", 3],
        ]
  )

  assert.deepEqual(
    (await getAllCategories()).map(
      ({ slug, count, toolCount, productCount }) => [
        slug,
        count,
        toolCount,
        productCount,
      ]
    ),
    [
      ["ai", 9, 2, 7],
      ["coding", 4, 4, 0],
      ["seo", 3, 0, 3],
    ]
  )
})

test("a category opens the page of the kind it has more of", () => {
  const getPath = (toolCount: number, productCount: number) =>
    getMainCategoryPath({ slug: "ai", toolCount, productCount })

  assert.equal(getPath(5, 2), ROUTES.TOOL_CATEGORY("ai"))
  assert.equal(getPath(2, 5), ROUTES.PRODUCT_CATEGORY("ai"))
  assert.equal(getPath(0, 1), ROUTES.PRODUCT_CATEGORY("ai"))
})

test("pages moved out of the sidebar stay linked from the footer", () => {
  const sidebarPaths = SIDEBAR_NAV.flatMap(({ items }) =>
    items.map(({ href }) => href)
  )
  const footerPaths = FOOTER_COLUMNS.flatMap(({ links }) =>
    links.map(({ href }) => href)
  )

  ;[ROUTES.TRENDING, ROUTES.GUIDE(GUIDE_SLUGS.LAUNCH_DATA)].forEach((path) => {
    assert.ok(!sidebarPaths.includes(path), path)
    assert.ok(footerPaths.includes(path), path)
  })
})
