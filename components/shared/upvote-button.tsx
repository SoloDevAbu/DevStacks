"use client"

import { ArrowBigUp } from "lucide-react"
import { HoverOutline } from "@/components/shared/hover-outline"
import { Button } from "@/components/ui/button"
import type { ItemKind } from "@/constants/items"
import { VOTE_LABEL, VOTE_PLACE, type VotePlace } from "@/constants/votes"
import { useItemVote } from "@/hooks/shared/use-item-vote"
import { cn } from "@/lib/utils"
import {
  upvoteButton,
  upvoteButtonActive,
  upvoteButtonDetail,
  upvoteButtonDetailActive,
  upvoteButtonDetailInactive,
  upvoteButtonInactive,
} from "@/utils/styles"

interface UpvoteButtonProps {
  kind: ItemKind
  slug: string
  name: string
  serverCount: number
  place: VotePlace
}

export const UpvoteButton = ({
  kind,
  slug,
  name,
  serverCount,
  place,
}: UpvoteButtonProps) => {
  const { isVoted, count, handleVote } = useItemVote({
    kind,
    slug,
    serverCount,
    place,
  })
  const isList = place === VOTE_PLACE.LIST
  const stateStyle = isList
    ? isVoted
      ? upvoteButtonActive
      : upvoteButtonInactive
    : isVoted
      ? upvoteButtonDetailActive
      : upvoteButtonDetailInactive

  return (
    <div className="group/btn relative inline-flex">
      <Button
        variant="outline"
        onClick={handleVote}
        aria-pressed={isVoted}
        aria-label={`Upvote ${name}. Upvotes: ${count.toLocaleString()}`}
        className={cn(upvoteButton, !isList && upvoteButtonDetail, stateStyle)}
      >
        <ArrowBigUp
          className="size-4"
          fill={isVoted ? "currentColor" : "none"}
        />
        {!isList && (
          <span>{isVoted ? VOTE_LABEL.VOTED : VOTE_LABEL.VOTE}</span>
        )}
        <span>{count.toLocaleString()}</span>
      </Button>
      {isList && <HoverOutline />}
    </div>
  )
}
