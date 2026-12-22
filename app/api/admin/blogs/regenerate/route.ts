import { NextResponse, after } from "next/server"
import { withAdmin } from "@/lib/auth/with-admin"
import { generateAndSaveLaunchBlog } from "@/lib/ai/launch-blog-service"
import { recordAdminAction } from "@/db/queries/admin/audit"
import { revalidateStory } from "@/lib/cache/story"
import { isBlogLive } from "@/lib/catalog/visibility"
import { submitToIndexNow } from "@/lib/seo/indexnow"
import { storyRegenerateSchema } from "@/lib/validation/admin"
import { ROUTES } from "@/constants/routes"
import { ADMIN_AUDIT_ACTION } from "@/constants/admin"
import { STORY_TIME_BUDGET_MS } from "@/constants/blog"

export const POST = withAdmin(async (req, { admin }) => {
  const parsed = storyRegenerateSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload.", details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const { itemType, itemId, force } = parsed.data
  const { success, blog, listingSlug, error } = await generateAndSaveLaunchBlog({
    itemType,
    itemId,
    forceRegenerate: force,
    timeBudgetMs: STORY_TIME_BUDGET_MS.ADMIN,
  })

  if (!success || !blog) {
    return NextResponse.json(
      { error: error || "The story could not be written." },
      { status: 502 }
    )
  }

  // The first story after an approval belongs to that approval, which is logged already.
  if (force) {
    await recordAdminAction({
      adminId: admin.id,
      action: ADMIN_AUDIT_ACTION.BLOG_REGENERATED,
      targetType: itemType,
      targetId: itemId,
      metadata: { blogSlug: blog.slug, status: blog.status },
    })
  }
  revalidateStory({ itemType, listingSlug, blogSlug: blog.slug })

  if (isBlogLive(blog)) {
    after(() => submitToIndexNow([ROUTES.BLOG_POST(blog.slug)]))
  }

  return NextResponse.json({ success: true, blog })
})
