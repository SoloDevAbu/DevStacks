import { NextResponse } from "next/server"
import { withAdmin } from "@/lib/auth/with-admin"
import { removeComment } from "@/db/queries/admin/comments"
import { revalidateCatalog } from "@/lib/cache/revalidate"
import { adminIdSchema, listingItemTypeSchema } from "@/lib/validation/admin"

export const DELETE = withAdmin<{ type: string; id: string }>(
  async (_req, { params, admin }) => {
    const { type, id } = await params
    const itemType = listingItemTypeSchema.safeParse(type)
    const commentId = adminIdSchema.safeParse(id)
    if (!itemType.success || !commentId.success) {
      return NextResponse.json({ error: "Invalid comment." }, { status: 400 })
    }

    const removed = await removeComment({
      itemType: itemType.data,
      id: commentId.data,
      adminId: admin.id,
    })
    if (!removed) {
      return NextResponse.json(
        { error: "This comment was already removed." },
        { status: 404 }
      )
    }

    revalidateCatalog({
      [itemType.data === "tool" ? "toolSlug" : "productSlug"]: removed.slug,
    })
    return NextResponse.json({
      success: true,
      cancelledRewards: removed.cancelledRewards,
    })
  }
)
