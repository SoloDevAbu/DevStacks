import Link from "next/link"
import { ROUTES } from "@/constants/routes"
import type { PodiumSpot } from "@/lib/rankings/podium"
import { getWinnersLabel } from "@/utils/launches/podium-copy"
import {
  inlineTextLink,
  launchWeekInfoLinks,
  launchWeekInfoRow,
  launchWeekWinnerItem,
  monoLabel,
} from "@/utils/styles"
import { getListingPath, NOFOLLOW_LINK_REL } from "@/utils/urls"

interface LaunchWeekResultsProps {
  podium: readonly PodiumSpot[]
  shareUrl: string
}

const BADGE_LABEL = "Top-3 winners: embed ranked badge"

const WinnerBadgeLink = ({
  podium,
}: Pick<LaunchWeekResultsProps, "podium">) => {
  const hasProducts = podium.some(({ item }) => item.itemKind === "product")
  const hasTools = podium.some(({ item }) => item.itemKind === "tool")

  if (hasProducts && hasTools) {
    return (
      <span>
        {BADGE_LABEL} (
        <Link href={ROUTES.DASHBOARD_PRODUCTS} className={inlineTextLink}>
          products
        </Link>{" "}
        ·{" "}
        <Link href={ROUTES.DASHBOARD_TOOLS} className={inlineTextLink}>
          tools
        </Link>
        )
      </span>
    )
  }

  return (
    <Link
      href={hasTools ? ROUTES.DASHBOARD_TOOLS : ROUTES.DASHBOARD_PRODUCTS}
      className={inlineTextLink}
    >
      {BADGE_LABEL} →
    </Link>
  )
}

export const LaunchWeekResults = ({
  podium,
  shareUrl,
}: LaunchWeekResultsProps) => (
  <section aria-label="Week results" className={launchWeekInfoRow}>
    {podium.length > 0 ? (
      <div className={launchWeekInfoLinks}>
        <h2 className={monoLabel}>{getWinnersLabel(podium)}</h2>
        <ol className={launchWeekInfoLinks}>
          {podium.map(({ rank, item }) => (
            <li key={item.id} className={launchWeekWinnerItem}>
              <span className={monoLabel}>#{rank}</span>
              <Link href={getListingPath(item)} className={inlineTextLink}>
                {item.name}
              </Link>
            </li>
          ))}
        </ol>
      </div>
    ) : (
      <span>No launch got a vote, so this week has no winners.</span>
    )}
    <div className={launchWeekInfoLinks}>
      {podium.length > 0 ? <WinnerBadgeLink podium={podium} /> : null}
      <a
        href={shareUrl}
        target="_blank"
        rel={NOFOLLOW_LINK_REL}
        className={inlineTextLink}
      >
        Share results on X ↗
      </a>
    </div>
  </section>
)
