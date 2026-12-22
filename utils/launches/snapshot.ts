import type { FeedItem } from "@/components/shared/feed-card"
import type { RankedItem } from "@/lib/rankings/types"

type SnapshotItem = Pick<FeedItem, "name"> | Pick<RankedItem, "name">

export const getLaunchItemVotes = (item: FeedItem | RankedItem): number =>
  "upvotesCount" in item ? item.upvotesCount : item.likesCount

export const formatTopNames = (names: readonly string[]): string => {
  if (names.length === 0) return ""
  if (names.length === 1) return names[0]
  if (names.length === 2) return `${names[0]} and ${names[1]}`
  return `${names[0]}, ${names[1]}, and ${names[2]}`
}

export const formatWeeklyLaunchesSnapshotSentence = ({
  year,
  week,
  items,
}: {
  year: number
  week: number
  items: readonly (FeedItem | RankedItem)[]
}): string => {
  if (items.length === 0) {
    return `This week in launches (Week ${week}, ${year}): no live products yet.`
  }

  const totalVotes = items.reduce(
    (sum, item) => sum + getLaunchItemVotes(item),
    0
  )
  const topNames = (items as readonly SnapshotItem[])
    .slice(0, 3)
    .map(({ name }) => name)
  const noun = items.length === 1 ? "live product" : "live products"
  const voteNoun = totalVotes === 1 ? "upvote" : "upvotes"
  const leaderPhrase =
    topNames.length > 0 ? `, led by ${formatTopNames(topNames)}` : ""

  return `This week in launches (Week ${week}, ${year}): ${items.length} ${noun} earned ${totalVotes} ${voteNoun}${leaderPhrase}.`
}
