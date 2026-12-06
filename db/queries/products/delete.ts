import { db } from "@/db"
import { launches, products } from "@/db/schema"
import { and, eq } from "drizzle-orm"

export const softDeleteProduct = async (slug: string, userId: string) => {
  const [existing] = await db
    .select({ id: products.id })
    .from(products)
    .where(
      and(
        eq(products.slug, slug),
        eq(products.submitterId, userId),
        eq(products.isDeleted, false)
      )
    )
    .limit(1)

  if (!existing) {
    throw new Error("Product not found or you are not authorized to delete it.")
  }

  return db.transaction(async (tx) => {
    const now = new Date()
    const [deleted] = await tx
      .update(products)
      .set({
        isDeleted: true,
        deletedAt: now,
        updatedAt: now,
      })
      .where(eq(products.id, existing.id))
      .returning()

    await tx
      .update(launches)
      .set({
        status: "rejected",
        launchStatus: "cancelled",
        updatedAt: now,
      })
      .where(eq(launches.productId, existing.id))

    return deleted
  })
}
