import { X_SHARE_URL, SITE_CONFIG } from "@/constants/site"
import type { PodiumSpot } from "@/lib/rankings/podium"
import { formatTopNames } from "@/utils/launches/snapshot"

const getPodiumNames = (podium: readonly PodiumSpot[]) =>
  formatTopNames(podium.map(({ item }) => item.name))

export const getWinnersLabel = (podium: readonly PodiumSpot[]) =>
  podium.length === 1 ? "Weekly winner" : "Weekly winners"

// Leads a finished week's description, so the winners' names survive a cut-off search result.
export const formatPodiumLead = (podium: readonly PodiumSpot[]) =>
  podium.length === 0
    ? ""
    : `${getWinnersLabel(podium)}: ${getPodiumNames(podium)}. `

export const getResultsShareUrl = ({
  podium,
  launchCount,
  weekLabel,
  year,
  pageUrl,
}: {
  podium: readonly PodiumSpot[]
  launchCount: number
  weekLabel: string
  year: number
  pageUrl: string
}) => {
  const week = `${weekLabel}, ${year}`
  const text =
    podium.length > 0
      ? `${SITE_CONFIG.name} ${week} results, ranked by community votes: ${getPodiumNames(podium)}`
      : `${launchCount} ${launchCount === 1 ? "launch" : "launches"} on ${SITE_CONFIG.name} in ${week}`

  return `${X_SHARE_URL}?${new URLSearchParams({ text, url: pageUrl })}`
}
