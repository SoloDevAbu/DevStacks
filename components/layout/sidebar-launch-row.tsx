"use client"

import { ChevronUp } from "lucide-react"
import type { FeedItem } from "@/components/shared/feed-card"
import { IntentLink } from "@/components/shared/intent-link"
import { ProductLogo } from "@/components/shared/product-logo"
import { VerifiedBadge } from "@/components/shared/verified-badge"
import { Skeleton } from "@/components/ui/skeleton"
import { TIER, type Tier } from "@/constants/plans"
import { ROUTES } from "@/constants/routes"
import { cn } from "@/lib/utils"
import { getFaviconUrl } from "@/utils/urls"
import {
  medalBadge,
  sidebarLaunchRow,
  sidebarLaunchRowBorder,
  sidebarLaunchVotes,
  tierCardBg,
  tierShimmerGradient,
} from "@/utils/styles"

export const SidebarLaunchSkeleton = ({ count = 3 }: { count?: number }) => (
  <div className="flex flex-col gap-1.5">
    {Array.from({ length: count }).map((_, index) => (
      <div
        key={index}
        className="flex items-center justify-between gap-3 p-2"
      >
        <Skeleton className="size-7 rounded-md" />
        <Skeleton className="h-3.5 flex-1 rounded-sm" />
        <Skeleton className="h-5 w-9 rounded-md" />
      </div>
    ))}
  </div>
)

export const SidebarLaunchRow = ({
  item,
  rank,
}: {
  item: FeedItem
  rank?: number
}) => {
  const isTool = item.itemKind === "tool"
  const votesCount =
    "upvotesCount" in item ? item.upvotesCount : item.likesCount
  const detailHref = isTool
    ? ROUTES.TOOL(item.slug)
    : ROUTES.PRODUCT(item.slug)
  const tier: Tier = (item.tier ?? TIER.FREE) as Tier
  const logoUrl = item.logoUrl?.trim() || getFaviconUrl(item.websiteUrl)

  return (
    <IntentLink
      href={detailHref}
      className={cn(
        sidebarLaunchRow,
        tierCardBg(tier),
        sidebarLaunchRowBorder(tier)
      )}
    >
      {tier !== TIER.FREE && (
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-lg">
          <div
            className={cn(
              "absolute inset-0 -translate-x-full animate-[shimmer_3s_infinite]",
              tierShimmerGradient(tier)
            )}
          />
        </div>
      )}

      <div className="relative z-10 flex min-w-0 items-center gap-2">
        {rank !== undefined && (
          <span
            className={cn(
              medalBadge(rank),
              "size-5 shrink-0 text-[10px] font-bold"
            )}
          >
            {rank}
          </span>
        )}
        <ProductLogo
          text={item.name.slice(0, 2).toUpperCase()}
          imageUrl={logoUrl}
          websiteUrl={item.websiteUrl}
          alt={item.name}
          className="size-7 shrink-0 rounded-md border border-slate-200/80 text-[10px]"
          imageClassName="p-0.5"
        />
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-xs font-semibold text-slate-800 transition-colors group-hover:text-indigo-600">
            {item.name}
          </span>
          <VerifiedBadge tier={tier} />
        </div>
      </div>

      <div className={cn("relative z-10", sidebarLaunchVotes)}>
        <ChevronUp className="size-3 text-slate-400 transition-colors group-hover:text-amber-500" />
        <span>{votesCount}</span>
      </div>
    </IntentLink>
  )
}
