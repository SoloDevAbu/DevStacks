"use client"

import { useState, useCallback } from "react"
import Link from "next/link"
import { MessageSquare, ChevronDown, AlertCircle, Send } from "lucide-react"
import { DetailSectionHeader } from "@/components/shared/detail-section-header"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Spinner } from "@/components/ui/spinner"
import { UpvoteButton } from "@/components/shared/upvote-button"
import { useSession } from "@/lib/auth/client"
import { useHasMounted } from "@/hooks/shared/use-has-mounted"
import { useUserInteractions } from "@/hooks/users/use-user-interactions"
import { useIntersectionObserver } from "@/hooks/shared/use-intersection-observer"
import { useAuthModal } from "@/components/auth/auth-modal-provider"
import {
  useItemComments,
  useCreateItemComment,
} from "@/hooks/comments/use-item-comments"
import type { CommentRewardDto } from "@/lib/api/rewards"
import type { ItemKind } from "@/constants/items"
import { formatCommentTime } from "@/utils/date"
import {
  clearCommentDraft,
  readCommentDraft,
  saveCommentDraft,
} from "@/utils/comments/draft"
import { describeCommentReward } from "@/utils/rewards/text"
import { containsLink } from "@/utils/comments/contains-link"
import {
  INITIAL_COMMENTS_LIMIT,
  COMMENTS_LOAD_MORE_STEP,
  MAX_COMMENT_LENGTH,
} from "@/constants/comments"
import { REWARDS_HREF } from "@/constants/rewards"
import { SIGN_IN_REASON, VOTE_PLACE } from "@/constants/votes"
import {
  commentSectionContainer,
  commentInputSection,
  commentRewardNote,
  commentVoteInvite,
  inlineTextLink,
  commentListContainer,
  commentItemRow,
  commentItemBody,
  commentItemTime,
  commentLoadMoreContainer,
} from "@/utils/styles"
import { cn } from "@/lib/utils"

// Far enough ahead that the list is usually ready by the time it scrolls into view.
const COMMENTS_PRELOAD_MARGIN = "400px"

interface CommentsSectionProps {
  entityType: ItemKind
  slug: string
  entityName: string
  votesCount: number
}

export const CommentsSection = ({
  entityType,
  slug,
  entityName,
  votesCount,
}: CommentsSectionProps) => {
  const { data: cachedSession } = useSession()
  // The server renders signed out; a cached session applies only after hydration to avoid a mismatch.
  const hasMounted = useHasMounted()
  const session = hasMounted ? cachedSession : null
  const { openAuthModal } = useAuthModal()
  const { isProductLiked, isToolUpvoted } = useUserInteractions()
  const isVoted =
    entityType === "product" ? isProductLiked(slug) : isToolUpvoted(slug)
  const [isInvitedToVote, setIsInvitedToVote] = useState(false)
  const [reward, setReward] = useState<CommentRewardDto | null>(null)
  // Null until the visitor types, so a comment written before signing in shows up again.
  const [typedText, setTypedText] = useState<string | null>(null)
  const savedDraft = hasMounted ? readCommentDraft(entityType, slug) : ""
  const commentText = typedText ?? savedDraft
  const [visibleCount, setVisibleCount] = useState(INITIAL_COMMENTS_LIMIT)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const [isListNear, setIsListNear] = useState(false)
  const listRef = useIntersectionObserver({
    enabled: !isListNear,
    rootMargin: COMMENTS_PRELOAD_MARGIN,
    onIntersect: () => setIsListNear(true),
  })

  const { data: comments = [], isPending: isLoadingComments } = useItemComments(
    entityType,
    slug,
    isListNear
  )
  const { mutate: createComment, isPending } = useCreateItemComment(
    entityType,
    slug
  )

  const hasLinkInText = containsLink(commentText)
  const isOverLength = commentText.length > MAX_COMMENT_LENGTH
  const isSubmitDisabled =
    commentText.trim().length === 0 ||
    hasLinkInText ||
    isOverLength ||
    isPending

  const handleSignIn = useCallback(() => {
    saveCommentDraft(entityType, slug, commentText)
    openAuthModal({
      title: "Sign in to post your comment",
      description:
        "Continue with Google. Your comment will still be here when you come back.",
      reason: SIGN_IN_REASON.COMMENT,
      redirectTo: `${window.location.pathname}#comments`,
    })
  }, [openAuthModal, entityType, slug, commentText])

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()

      if (isSubmitDisabled) return
      if (!session?.user) {
        handleSignIn()
        return
      }

      setSubmitError(null)
      createComment(
        { body: commentText.trim() },
        {
          onSuccess: (posted) => {
            setReward(posted.reward)
            clearCommentDraft(entityType, slug)
            setTypedText("")
            setIsInvitedToVote(!isVoted)
          },
          onError: (err) => {
            setSubmitError(
              err instanceof Error ? err.message : "Failed to post comment"
            )
          },
        }
      )
    },
    [
      session?.user,
      handleSignIn,
      isSubmitDisabled,
      commentText,
      createComment,
      entityType,
      slug,
      isVoted,
    ]
  )

  const handleLoadMore = useCallback(() => {
    setVisibleCount((prev) => prev + COMMENTS_LOAD_MORE_STEP)
  }, [])

  const displayedComments = comments.slice(0, visibleCount)
  const hasMore = comments.length > visibleCount
  const remainingCount = comments.length - visibleCount

  return (
    <section id="comments" className={commentSectionContainer}>
      <DetailSectionHeader
        title="Discussion & Comments"
        subtitle={`Questions, feedback, and insights from developers about ${entityName}`}
        icon={MessageSquare}
        theme="blue"
      />

      <div className={commentInputSection}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="flex items-center gap-2.5">
            <Avatar className="size-7 border border-border">
              {session?.user?.image ? (
                <AvatarImage
                  src={session.user.image}
                  alt={session.user.name || "User"}
                />
              ) : (
                <AvatarFallback className="bg-slate-100 text-[10px] font-semibold text-slate-500">
                  ?
                </AvatarFallback>
              )}
            </Avatar>
            <span className="text-xs font-semibold text-slate-800">
              {session?.user
                ? `Commenting as ${session.user.name || "Developer"}`
                : "Leave a comment..."}
            </span>
          </div>

          <Textarea
            value={commentText}
            onChange={(e) => {
              setTypedText(e.target.value)
              if (submitError) setSubmitError(null)
            }}
            aria-label="Your comment"
            placeholder="Ask a question, share feedback, or leave a thought (links are not allowed)..."
            rows={3}
            className="resize-none rounded-md bg-white p-3 text-xs leading-relaxed"
          />

          {hasLinkInText && (
            <div className="flex items-center gap-1.5 text-xs text-rose-600">
              <AlertCircle className="size-3.5 shrink-0" />
              <span>Links are not allowed in comments.</span>
            </div>
          )}

          {submitError && (
            <div className="flex items-center gap-1.5 text-xs text-rose-600">
              <AlertCircle className="size-3.5 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <span
              className={cn(
                "font-mono text-[11px]",
                isOverLength ? "font-bold text-rose-600" : "text-slate-400"
              )}
            >
              {commentText.length}/{MAX_COMMENT_LENGTH}
            </span>

            <Button
              type="submit"
              size="sm"
              disabled={isSubmitDisabled}
              className="h-8 gap-1.5 rounded-none px-4 text-xs font-semibold"
            >
              {isPending ? (
                <>
                  <Spinner className="size-3.5" />
                  Posting...
                </>
              ) : (
                <>
                  <Send className="size-3" />
                  {session?.user ? "Post Comment" : "Sign in to post"}
                </>
              )}
            </Button>
          </div>
        </form>

        {reward && (
          <p role="status" className={commentRewardNote}>
            {describeCommentReward(reward)}{" "}
            <Link href={REWARDS_HREF} className={inlineTextLink}>
              How rewards work
            </Link>
          </p>
        )}

        {isInvitedToVote && (
          <div className={commentVoteInvite}>
            <p>
              Thanks for your comment. If you like {entityName}, upvote it too.
            </p>
            <UpvoteButton
              kind={entityType}
              slug={slug}
              name={entityName}
              serverCount={votesCount}
              place={VOTE_PLACE.AFTER_COMMENT}
            />
          </div>
        )}
      </div>

      {/* Comments List */}
      <div ref={listRef} className={commentListContainer}>
        {isLoadingComments ? (
          <div className="flex items-center justify-center p-8">
            <Spinner className="size-5 text-slate-400" />
          </div>
        ) : displayedComments.length > 0 ? (
          displayedComments.map((comment) => {
            const avatarSrc = comment.user?.image || comment.user?.avatarUrl
            const userName = comment.user?.name || "Anonymous Developer"

            return (
              <div key={comment.id} className={commentItemRow}>
                <div className="flex items-center gap-2.5">
                  <Avatar className="size-7 border border-border">
                    {avatarSrc && (
                      <AvatarImage src={avatarSrc} alt={userName} />
                    )}
                    <AvatarFallback className="bg-slate-900 text-[10px] text-white">
                      {userName.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      {userName}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className={commentItemTime}>
                      {formatCommentTime(comment.createdAt)}
                    </span>
                  </div>
                </div>

                <p className={commentItemBody}>{comment.body}</p>
              </div>
            )
          })
        ) : (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <MessageSquare className="mb-2 size-6 text-slate-300" />
            <p className="text-xs font-semibold text-slate-700">
              No comments yet
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Be the first to share your thoughts or ask a question!
            </p>
          </div>
        )}
      </div>

      {/* Load More Button (only rendered when there are more comments) */}
      {hasMore && (
        <div className={commentLoadMoreContainer}>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleLoadMore}
            className="gap-1.5 rounded-none text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ChevronDown className="size-3.5" />
            Load More Comments ({remainingCount} remaining)
          </Button>
        </div>
      )}
    </section>
  )
}
