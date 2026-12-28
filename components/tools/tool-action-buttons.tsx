"use client"

import { Bookmark, ExternalLink } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { UpvoteButton } from "@/components/shared/upvote-button"
import { ITEM_KIND } from "@/constants/items"
import { VOTE_PLACE } from "@/constants/votes"
import { useBookmarkTool } from "@/hooks/tools/use-bookmark-tool"
import { useUserInteractions } from "@/hooks/users/use-user-interactions"
import { useSession } from "@/lib/auth/client"
import { useAuthModal } from "@/hooks/auth/use-auth-modal"
import { getOutboundUrl, getLinkRel } from "@/utils/urls"
import { trackExternalVisit } from "@/lib/api/analytics"
import { trackOutboundClick } from "@/lib/analytics/events"
import { cn } from "@/lib/utils"
import { bookmarkButtonActive, bookmarkButtonInactive } from "@/utils/styles"

interface ToolActionButtonsProps {
  slug: string
  name: string
  toolId?: string
  tier?: string | null
  badgeVerified?: boolean
  initialUpvotes: number
  websiteUrl?: string | null
  githubUrl?: string | null
  appStoreUrl?: string | null
  playStoreUrl?: string | null
  chromeExtensionUrl?: string | null
  isViewOnly?: boolean
}

export const ToolActionButtons = ({
  slug,
  name,
  toolId,
  tier,
  badgeVerified,
  initialUpvotes,
  websiteUrl,
  isViewOnly = false,
}: ToolActionButtonsProps) => {
  const { data: session } = useSession()
  const { requireAuth } = useAuthModal()
  const bookmarkMutation = useBookmarkTool()
  const { isToolBookmarked } = useUserInteractions()

  const isBookmarked = isToolBookmarked(toolId, slug)

  const isBookmarking =
    bookmarkMutation.isPending && bookmarkMutation.variables?.slug === slug

  const handleBookmark = () => {
    requireAuth(
      () => {
        if (!session?.user?.id) return
        bookmarkMutation.mutate({ slug, userId: session.user.id })
      },
      {
        title: "Sign in to bookmark",
        description:
          "Sign in with your Google account to bookmark tools to your library.",
      }
    )
  }

  const outboundUrl = getOutboundUrl(websiteUrl, "launchnests")
  const linkRel = getLinkRel(tier, badgeVerified)

  return (
    <div className="flex flex-wrap items-center gap-3">
      {!isViewOnly && (
        <UpvoteButton
          kind={ITEM_KIND.TOOL}
          slug={slug}
          name={name}
          serverCount={initialUpvotes}
          place={VOTE_PLACE.DETAIL}
        />
      )}

      {websiteUrl && (
        <a
          href={outboundUrl}
          target="_blank"
          rel={linkRel}
          onClick={() => {
            if (isViewOnly) return
            trackOutboundClick({
              linkUrl: websiteUrl,
              itemId: toolId,
              itemType: "tool",
              slug,
            })
            if (toolId) {
              trackExternalVisit({
                itemType: "tool",
                id: toolId,
                targetUrl: websiteUrl,
              })
            }
          }}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "h-8 gap-2 rounded-lg border-slate-200 bg-white px-3 text-slate-700 hover:bg-slate-50"
          )}
        >
          <span>Visit Website</span>
          <ExternalLink className="size-3.5 text-slate-400" />
        </a>
      )}

      {!isViewOnly && (
        <Button
          variant="outline"
          onClick={handleBookmark}
          disabled={isBookmarking}
          className={isBookmarked ? bookmarkButtonActive : bookmarkButtonInactive}
        >
          <Bookmark
            className="size-4"
            fill={isBookmarked ? "currentColor" : "none"}
          />
          {isBookmarked ? "Bookmarked" : "Bookmark"}
        </Button>
      )}
    </div>
  )
}
