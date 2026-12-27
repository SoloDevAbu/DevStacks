"use client"

import { Fragment, type ReactNode } from "react"
import { FeedCard, type FeedItem } from "@/components/shared/feed-card"
import { RANKING_MODE, type RankingMode } from "@/constants/rankings"
import { useDebounce } from "@/hooks/shared/use-debounce"
import { useFlipList } from "@/hooks/shared/use-flip-list"
import { useUserInteractions } from "@/hooks/users/use-user-interactions"
import { getFeedAdIndex } from "@/utils/ads/feed-slot"
import {
  applyPaidPlacement,
  calculatePopularScore,
  compareByCommunityVotes,
  compareByPopularScore,
} from "@/lib/rankings/compare"

// The count changes on click and the row moves just after, so it never slides away from under the
// pointer and a quick like then unlike leaves it where it was.
const RERANK_DELAY_MS = 400
const ID_SEPARATOR = ","

const RANKING_COMPARATORS = {
  [RANKING_MODE.COMMUNITY]: compareByCommunityVotes,
  [RANKING_MODE.POPULAR]: compareByPopularScore,
}

interface RankedFeedListProps {
  items: FeedItem[]
  mode: RankingMode
  showMedals?: boolean
  promotedFirst?: boolean
  adSlot?: ReactNode
}

export const RankedFeedList = ({
  items,
  mode,
  showMedals,
  promotedFirst = false,
  adSlot,
}: RankedFeedListProps) => {
  const { getProductLikes, getToolUpvotes } = useUserInteractions()

  const liveItems = items.map((item) => {
    if (item.itemKind === "product") {
      return {
        ...item,
        likesCount: getProductLikes(item.slug, item.likesCount),
      }
    }

    const upvotesCount = getToolUpvotes(item.slug, item.upvotesCount)
    return {
      ...item,
      upvotesCount,
      score: calculatePopularScore(
        item.buildsCount,
        upvotesCount,
        item.viewsCount
      ),
    }
  })

  const rankedIds = useDebounce(
    [...liveItems]
      .sort(RANKING_COMPARATORS[mode])
      .map(({ id }) => id)
      .join(ID_SEPARATOR),
    RERANK_DELAY_MS
  )
  const listRef = useFlipList<HTMLOListElement>(rankedIds)

  const ranks = new Map(
    rankedIds.split(ID_SEPARATOR).map((id, rank) => [id, rank])
  )
  const getRank = ({ id }: FeedItem) => ranks.get(id) ?? items.length
  const voteOrderedItems = [...items].sort((a, b) => getRank(a) - getRank(b))
  const orderedItems: FeedItem[] = promotedFirst
    ? applyPaidPlacement(voteOrderedItems)
    : voteOrderedItems

  const adIndex = getFeedAdIndex(orderedItems.length)

  return (
    <ol ref={listRef} className="flex flex-col">
      {orderedItems.map((item, index) => (
        <Fragment key={item.id}>
          <li data-flip-id={item.id}>
            <FeedCard item={item} index={index} showMedals={showMedals} />
          </li>
          {adSlot && index + 1 === adIndex ? <li>{adSlot}</li> : null}
        </Fragment>
      ))}
    </ol>
  )
}
