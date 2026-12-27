"use client"

import { useState, type ReactNode } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { CreateAdDialog } from "@/components/ads/create-ad-dialog"
import { ProductLogo } from "@/components/shared/product-logo"
import { VerifiedBadge } from "@/components/shared/verified-badge"
import {
  AD_LABEL,
  AD_PLACEMENT,
  AD_PRICING,
  AD_TIER_BONUS,
  DEFAULT_AD_CTA,
} from "@/constants/ads"
import { PLANS, TIER } from "@/constants/plans"
import { useActiveAds } from "@/hooks/ads/use-active-ads"
import { useAdImpressions } from "@/hooks/ads/use-ad-impressions"
import type { ActiveAdDto } from "@/lib/api/ads"
import { cn } from "@/lib/utils"
import { pickFeedAd } from "@/utils/ads/feed-slot"
import { getAdClickUrl, SPONSORED_LINK_REL } from "@/utils/ads/links"
import {
  cardLogo,
  directoryCardContent,
  feedAdButton,
  feedAdCard,
  feedAdEmptyLogo,
  feedAdPlaceholder,
  feedAdText,
  feedAdTitle,
  feedAdTitleRow,
  promotedBadge,
} from "@/utils/styles"
import { getFaviconUrl } from "@/utils/urls"

interface FeedAdRowProps {
  logo: ReactNode
  title: ReactNode
  text: string
  isSponsored?: boolean
  action: ReactNode
}

const FeedAdRow = ({
  logo,
  title,
  text,
  isSponsored = false,
  action,
}: FeedAdRowProps) => (
  <Card className={feedAdCard}>
    <CardContent className={directoryCardContent}>
      <div className="hidden w-6 shrink-0 sm:block" />
      {logo}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className={feedAdTitleRow}>
          {title}
          {isSponsored ? (
            <Badge variant="outline" className={promotedBadge}>
              {AD_LABEL}
            </Badge>
          ) : null}
        </div>
        <p className={feedAdText}>{text}</p>
      </div>
      {action}
    </CardContent>
  </Card>
)

const BookedFeedAd = ({ ad }: { ad: ActiveAdDto }) => {
  const impressionRef = useAdImpressions([ad])
  const linkProps = {
    href: getAdClickUrl(ad.id),
    target: "_blank",
    rel: SPONSORED_LINK_REL,
  }

  return (
    <div ref={impressionRef}>
      <FeedAdRow
        logo={
          <a {...linkProps} className="shrink-0" title={`Visit ${ad.name}`}>
            <ProductLogo
              text={ad.name.slice(0, 2).toUpperCase()}
              bgColor="bg-slate-900"
              textColor="text-white"
              imageUrl={ad.logoUrl?.trim() || getFaviconUrl(ad.websiteUrl)}
              websiteUrl={ad.websiteUrl}
              alt={ad.name}
              className={cardLogo}
            />
          </a>
        }
        title={
          <a
            {...linkProps}
            className={cn(feedAdTitle, "hover:text-indigo-600")}
          >
            <span className="truncate">{ad.name}</span>
            <VerifiedBadge tier={ad.tier ?? TIER.FREE} />
          </a>
        }
        text={ad.tagline}
        isSponsored
        action={
          <Button
            variant="outline"
            className={feedAdButton}
            nativeButton={false}
            render={<a {...linkProps} />}
          >
            <span className="truncate">{ad.ctaText || DEFAULT_AD_CTA}</span>
            <span aria-hidden="true" className="hidden sm:inline">
              ↗
            </span>
          </Button>
        }
      />
    </div>
  )
}

const OpenFeedAd = () => {
  const [dialogOpen, setDialogOpen] = useState(false)

  return (
    <>
      <FeedAdRow
        logo={
          <div className={cn(cardLogo, feedAdEmptyLogo)} aria-hidden="true">
            Ad
          </div>
        }
        title={<p className={feedAdTitle}>Your product here</p>}
        text={`$${AD_PRICING[AD_PLACEMENT.FEED].pricePerWeek} a week. ${AD_TIER_BONUS.PREMIUM_THRESHOLD}+ weeks include a free ${PLANS[TIER.PREMIUM].name} upgrade.`}
        action={
          <Button
            variant="outline"
            className={feedAdButton}
            onClick={() => setDialogOpen(true)}
          >
            Book spot
          </Button>
        }
      />
      <CreateAdDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        defaultPlacement={AD_PLACEMENT.FEED}
      />
    </>
  )
}

export const FeedAdSlot = () => {
  const { data: ads = [], isPending } = useActiveAds(AD_PLACEMENT.FEED)
  const [turn] = useState(Math.random)
  const ad = pickFeedAd(ads, turn)

  if (isPending) return <div className={feedAdPlaceholder} />
  return ad ? <BookedFeedAd key={ad.id} ad={ad} /> : <OpenFeedAd />
}
