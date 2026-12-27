"use client"

import { Badge } from "@/components/ui/badge"
import { CommandItem } from "@/components/ui/command"
import { ItemTypeBadge } from "@/components/shared/item-type-badge"
import { ProductLogo } from "@/components/shared/product-logo"
import { UpcomingBadge } from "@/components/shared/upcoming-badge"
import { VerifiedBadge } from "@/components/shared/verified-badge"
import type { SearchListing } from "@/db/queries/search/listings"
import { cn } from "@/lib/utils"
import { pricingBadgeColor } from "@/utils/styles"
import { getListingPath } from "@/utils/urls"

interface SearchResultItemProps {
  listing: SearchListing
  onSelect: (url: string) => void
}

export const SearchResultItem = ({
  listing,
  onSelect,
}: SearchResultItemProps) => (
  <CommandItem
    value={`${listing.itemKind}-${listing.slug}`}
    onSelect={() => onSelect(getListingPath(listing))}
    className="flex cursor-pointer items-center gap-2.5 px-2.5 py-2"
  >
    <ProductLogo
      text={listing.name.slice(0, 2).toUpperCase()}
      imageUrl={listing.logoUrl}
      websiteUrl={listing.websiteUrl}
      alt={listing.name}
      className="size-7 shrink-0 rounded-md border border-slate-200 text-xs shadow-2xs"
    />
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="flex items-center gap-1.5">
        <span className="truncate font-semibold text-slate-900">
          {listing.name}
        </span>
        <VerifiedBadge tier={listing.tier} className="size-3.5 shrink-0" />
        {listing.isUpcoming ? (
          <UpcomingBadge />
        ) : (
          listing.pricing && (
            <Badge
              variant="outline"
              className={cn(
                "px-1 py-0 text-[10px]",
                pricingBadgeColor(listing.pricing)
              )}
            >
              {listing.pricing}
            </Badge>
          )
        )}
      </div>
      {listing.tagline && (
        <p className="truncate text-[11px] text-muted-foreground">
          {listing.tagline}
        </p>
      )}
    </div>
    <ItemTypeBadge kind={listing.itemKind} className="shrink-0 text-[10px]" />
  </CommandItem>
)
