import { NextResponse } from "next/server"
import { withAdmin } from "@/lib/auth/with-admin"
import { moveStoryToReview } from "@/db/queries/admin/stories"
import { revalidateStory } from "@/lib/cache/story"
import { storyVersionSchema } from "@/lib/validation/admin"

export const POST = withAdmin(async (req, { admin }) => {
  const parsed = storyVersionSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload.", details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const { version, ...ref } = parsed.data
  const result = await moveStoryToReview(ref, { adminId: admin.id, version })
  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: result.status })
  }

  const { blog, listingSlug } = result
  revalidateStory({ itemType: ref.itemType, listingSlug, blogSlug: blog.slug })
  return NextResponse.json({ success: true, blog })
})
