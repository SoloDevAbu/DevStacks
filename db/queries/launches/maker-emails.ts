import { eq, inArray } from "drizzle-orm"
import { db } from "@/db"
import { products, tools, users } from "@/db/schema"
import type { RankedItem } from "@/lib/rankings/types"

const selectMakerEmails = (
  table: typeof tools | typeof products,
  ids: string[]
) =>
  db
    .select({ id: table.id, email: users.email })
    .from(table as typeof tools)
    .innerJoin(users, eq(table.submitterId, users.id))
    .where(inArray(table.id, ids))

// Listing id to maker email. Catalog tools nobody submitted have no maker, so they are left out.
export const getMakerEmails = async (
  listings: readonly Pick<RankedItem, "id" | "itemKind">[]
): Promise<Map<string, string>> => {
  const idsOf = (kind: RankedItem["itemKind"]) =>
    listings.filter(({ itemKind }) => itemKind === kind).map(({ id }) => id)
  const toolIds = idsOf("tool")
  const productIds = idsOf("product")

  const rows = await Promise.all([
    toolIds.length > 0 ? selectMakerEmails(tools, toolIds) : [],
    productIds.length > 0 ? selectMakerEmails(products, productIds) : [],
  ])

  return new Map(
    rows
      .flat()
      .map(({ id, email }) => [id, email.trim()] as const)
      .filter(([, email]) => email.length > 0)
  )
}
