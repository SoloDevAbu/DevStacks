import { NextResponse, after } from "next/server"
import { withAdmin } from "@/lib/auth/with-admin"
import { publishStory } from "@/db/queries/admin/stories"
import { revalidateStory } from "@/lib/cache/story"
import { isBlogLive } from "@/lib/catalog/visibility"
import { submitToIndexNow } from "@/lib/seo/indexnow"
import { storyPublishSchema } from "@/lib/validation/admin"
import { ROUTES } from "@/constants/routes"

export const POST = withAdmin(async (req, { admin }) => {
  const parsed = storyPublishSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload.", details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const { version, ...ref } = parsed.data
  const result = await publishStory(ref, { adminId: admin.id, version })
  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: result.status })
  }

  const { blog, listingSlug } = result
  revalidateStory({ itemType: ref.itemType, listingSlug, blogSlug: blog.slug })

  // A story scheduled for a later launch is announced by the weekly rollover.
  if (isBlogLive(blog)) {
    after(() => submitToIndexNow([ROUTES.BLOG_POST(blog.slug)]))
  }

  return NextResponse.json({ success: true, blog })
})
