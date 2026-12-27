import Link from "next/link"
import { ProductLogo } from "@/components/shared/product-logo"
import { UpcomingBadge } from "@/components/shared/upcoming-badge"
import type { SearchListing } from "@/db/queries/search/listings"
import { formatLaunchStart } from "@/utils/iso-weeks"
import {
  mutedText,
  upcomingListingLink,
  upcomingMatchRow,
} from "@/utils/styles"
import { getListingPath } from "@/utils/urls"

interface UpcomingMatchesProps {
  listings: SearchListing[]
}

// Launches that match the search but can't be voted on yet, so they stay out of the ranked list.
export const UpcomingMatches = ({ listings }: UpcomingMatchesProps) => {
  if (listings.length === 0) return null

  return (
    <section aria-label="Upcoming launches that match your search">
      {listings.map((listing) => (
        <div key={listing.id} className={upcomingMatchRow}>
          <ProductLogo
            text={listing.name.slice(0, 2).toUpperCase()}
            imageUrl={listing.logoUrl}
            websiteUrl={listing.websiteUrl}
            alt={listing.name}
            className="size-8 shrink-0 border border-slate-200 text-xs"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Link
                href={getListingPath(listing)}
                className={upcomingListingLink}
              >
                {listing.name}
              </Link>
              <UpcomingBadge />
            </div>
            <p className="truncate text-xs text-slate-500">{listing.tagline}</p>
          </div>
          {listing.launchYear && listing.launchWeek && (
            <p className={mutedText}>
              Launches{" "}
              {formatLaunchStart(listing.launchYear, listing.launchWeek)}
            </p>
          )}
        </div>
      ))}
    </section>
  )
}
