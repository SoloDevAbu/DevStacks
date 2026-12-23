import type { Metadata } from "next"
import { requireAdmin } from "@/lib/auth/admin"
import { getStoriesToReview } from "@/db/queries/admin/stories"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { StoryReviewRow } from "@/components/admin/story-review-row"
import { STORY_SPEC } from "@/lib/ai/story-spec"
import { PAID_TIERS, PLANS } from "@/constants/plans"
import { adminEmptyState, adminStoryList } from "@/utils/admin/styles"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Launch stories" }

const MINIMUMS = PAID_TIERS.map(
  (tier) =>
    `${PLANS[tier].name} ${STORY_SPEC[tier].minWords.toLocaleString("en-US")} words`
).join(", ")

export default async function AdminStoriesPage() {
  await requireAdmin()
  const stories = await getStoriesToReview()

  return (
    <>
      <AdminPageHeader
        title="Launch stories"
        description={`${stories.length} to look at. Minimum length: ${MINIMUMS}.`}
      />
      {stories.length === 0 ? (
        <p className={adminEmptyState}>No stories need your attention.</p>
      ) : (
        <div className={adminStoryList}>
          {stories.map((story) => (
            <StoryReviewRow key={`${story.itemType}-${story.itemId}`} story={story} />
          ))}
        </div>
      )}
    </>
  )
}
