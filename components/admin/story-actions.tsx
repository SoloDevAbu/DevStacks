"use client"

import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/toast"
import { ConfirmButton } from "@/components/admin/confirm-button"
import {
  useMoveBlogToReview,
  usePublishBlog,
  useRegenerateBlog,
} from "@/hooks/admin/use-admin"
import type { StorySummary } from "@/db/queries/admin/stories"
import { EDGE_HTML_CACHE } from "@/constants/edge-cache"
import { ROUTES } from "@/constants/routes"
import { PLANS } from "@/constants/plans"
import { STORY_QUOTATION_HINT } from "@/constants/blog"
import { formatAdminDateTime, toErrorMessage } from "@/utils/admin/format"

// Visitors get stored copies that a take-down cannot clear: every Cloudflare location shows its copy
// until it is FRESH_SECONDS old, then once more to the next visitor, and only then drops it.
const COPIES_NOTE = `Visitors can still see a stored copy for about ${EDGE_HTML_CACHE.FRESH_SECONDS / 60} minutes, and in a few places once more within ${EDGE_HTML_CACHE.STALE_SECONDS / 86_400} days.`

interface StoryActionsProps {
  story: Pick<
    StorySummary,
    | "itemType"
    | "itemId"
    | "tier"
    | "words"
    | "hasQuotation"
    | "isLive"
    | "isWriting"
    | "slug"
    | "version"
    | "canWrite"
    | "canPublish"
    | "canMoveToReview"
  >
  minWords: number
  alwaysReview: boolean
}

export const StoryActions = ({ story, minWords, alwaysReview }: StoryActionsProps) => {
  const regenerate = useRegenerateBlog()
  const publish = usePublishBlog()
  const moveToReview = useMoveBlogToReview()
  const { itemType, itemId, tier, words, isLive, isWriting, slug, version } = story
  const busy =
    regenerate.isPending || publish.isPending || moveToReview.isPending || isWriting
  const plan = PLANS[tier].name

  const regenerateWarning = !isLive
    ? null
    : alwaysReview
      ? `This story is public now. The new version needs your approval, so the page will show “not found” until you publish it. ${COPIES_NOTE}`
      : `This story is public now. The new version replaces it at once, unless it has fewer than ${minWords} words or contains a quotation. Then the page will show “not found” until you publish it. ${COPIES_NOTE}`

  const publishWarning =
    [
      words < minWords &&
        `This story has ${words.toLocaleString("en-US")} words. ${plan} stories should have at least ${minWords.toLocaleString("en-US")}.`,
      story.hasQuotation && STORY_QUOTATION_HINT,
    ]
      .filter(Boolean)
      .join(" ") || null

  const moveWarning = isLive
    ? `This story is public now. Its page will show “not found” until you publish it again. ${COPIES_NOTE}`
    : null

  const runRegenerate = async () => {
    try {
      const blog = await regenerate.mutateAsync({ itemType, itemId })
      toast.success(
        blog.status === "draft" ? "Story written. It is waiting for review." : "Story written"
      )
    } catch (err) {
      toast.error(toErrorMessage(err))
    }
  }

  const runPublish = async () => {
    if (!version) return
    try {
      const blog = await publish.mutateAsync({ itemType, itemId, version })
      toast.success(
        blog.status === "scheduled"
          ? `Approved. Goes live ${formatAdminDateTime(blog.publishedAt)}`
          : "Story published"
      )
    } catch (err) {
      toast.error(toErrorMessage(err))
    }
  }

  const runMoveToReview = async () => {
    if (!version) return
    try {
      await moveToReview.mutateAsync({ itemType, itemId, version })
      toast.success(
        isLive ? `Taken down. ${COPIES_NOTE}` : "Moved back to review. It will not go live by itself."
      )
    } catch (err) {
      toast.error(toErrorMessage(err))
    }
  }

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2">
      {slug && (
        <Button
          variant="outline"
          nativeButton={false}
          render={
            // A plain link: the preview route sets a cookie, so it must not be prefetched.
            <a
              href={isLive ? ROUTES.BLOG_POST(slug) : ROUTES.BLOG_PREVIEW(slug)}
              target="_blank"
            />
          }
        >
          {isLive ? "View ↗" : "Preview ↗"}
        </Button>
      )}
      {story.canMoveToReview && (
        <ConfirmButton
          variant="outline"
          disabled={busy}
          warning={moveWarning}
          title="Take this story down?"
          confirmLabel="Move back to review"
          onConfirm={runMoveToReview}
        >
          {moveToReview.isPending ? "Moving…" : "Move back to review"}
        </ConfirmButton>
      )}
      {story.canWrite && (
        <ConfirmButton
          variant="outline"
          disabled={busy}
          warning={regenerateWarning}
          title="Regenerate a public story?"
          confirmLabel="Regenerate"
          onConfirm={runRegenerate}
        >
          {regenerate.isPending || isWriting ? "Writing…" : slug ? "Regenerate" : "Write story"}
        </ConfirmButton>
      )}
      {story.canPublish && (
        <ConfirmButton
          disabled={busy}
          warning={publishWarning}
          title="Publish this story?"
          confirmLabel="Publish anyway"
          onConfirm={runPublish}
        >
          {publish.isPending ? "Publishing…" : "Publish"}
        </ConfirmButton>
      )}
    </div>
  )
}
