import Link from "next/link"
import { StatusBadge } from "@/components/admin/status-badge"
import { StoryActions } from "@/components/admin/story-actions"
import { ItemTypeBadge } from "@/components/shared/item-type-badge"
import type { StorySummary } from "@/db/queries/admin/stories"
import { STORY_SPEC } from "@/lib/ai/story-spec"
import { STORY_REVIEW_LABEL } from "@/constants/blog"
import { PLANS } from "@/constants/plans"
import { ROUTES } from "@/constants/routes"
import { formatAdminDateTime } from "@/utils/admin/format"
import { adminCellTitle, adminStoryBadge, adminStoryRow } from "@/utils/admin/styles"
import { mutedText } from "@/utils/styles"

const getStateBadge = ({ isWriting, isLive, slug }: StorySummary) => {
  if (isWriting) return { label: "Being written", className: adminStoryBadge.writing }
  if (isLive) return { label: "Live", className: adminStoryBadge.live }
  return slug ? { label: "Not public", className: adminStoryBadge.scheduled } : null
}

const describeWords = (words: number, minWords: number) => {
  const count = words.toLocaleString("en-US")
  const minimum = minWords.toLocaleString("en-US")
  return `${count} words, minimum ${minimum}`
}

export const StoryReviewRow = ({ story }: { story: StorySummary }) => {
  const { alwaysReview, minWords } = STORY_SPEC[story.tier]
  const review = story.reason ? STORY_REVIEW_LABEL[story.reason] : null
  const state = getStateBadge(story)
  const { itemType, itemId, tier, words, isLive, isWriting, slug, version, canPublish } =
    story

  return (
    <div className={adminStoryRow}>
      <div className="flex min-w-0 flex-col gap-2">
        <Link href={ROUTES.ADMIN_SUBMISSION(itemType, itemId)} className={adminCellTitle}>
          {story.name}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {review && story.reason && (
            <StatusBadge label={review.label} className={adminStoryBadge[story.reason]} />
          )}
          {state && <StatusBadge {...state} />}
          <ItemTypeBadge kind={itemType} />
          <span className={mutedText}>{PLANS[tier].name}</span>
        </div>
        <p className={mutedText}>
          {slug ? `${describeWords(words, minWords)} · ` : ""}
          Launch {formatAdminDateTime(story.launchDate)}
        </p>
        {review && <p className={mutedText}>{review.hint}</p>}
        {story.error && <p className="text-xs break-words text-red-700">{story.error}</p>}
      </div>
      <StoryActions
        story={{ itemType, itemId, tier, words, isLive, isWriting, slug, version, canPublish }}
        minWords={minWords}
        alwaysReview={alwaysReview}
      />
    </div>
  )
}
