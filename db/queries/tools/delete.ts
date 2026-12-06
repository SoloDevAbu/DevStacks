import { db } from "@/db"
import { launches, tools } from "@/db/schema"
import { and, eq } from "drizzle-orm"

export const softDeleteTool = async (slug: string, userId: string) => {
  const [existing] = await db
    .select({ id: tools.id })
    .from(tools)
    .where(
      and(
        eq(tools.slug, slug),
        eq(tools.submitterId, userId),
        eq(tools.isDeleted, false)
      )
    )
    .limit(1)

  if (!existing) {
    throw new Error("Tool not found or you are not authorized to delete it.")
  }

  return db.transaction(async (tx) => {
    const now = new Date()
    const [deleted] = await tx
      .update(tools)
      .set({
        isDeleted: true,
        deletedAt: now,
        updatedAt: now,
      })
      .where(eq(tools.id, existing.id))
      .returning()

    await tx
      .update(launches)
      .set({
        status: "rejected",
        launchStatus: "cancelled",
        updatedAt: now,
      })
      .where(eq(launches.toolId, existing.id))

    return deleted
  })
}
