"use client"

import { useEffect, useRef } from "react"
import { toast } from "@/components/ui/toast"
import { DASHBOARD_LISTING_PARAMS } from "@/constants/routes"
import { TIER } from "@/constants/plans"
import {
  UPGRADED_PARAM,
  UPGRADE_RETURN_PARAMS,
  getUpgradeReturnNotice,
} from "@/utils/dashboard/upgrade-return"

interface DialogListing {
  slug: string
  tier: string | null
}

// Email links land on the list with ?upgrade=<slug> or ?badge=<slug>; this opens that listing's
// dialog once and cleans the URL so a refresh doesn't reopen it.
export const useListingDialogParams = <T extends DialogListing>({
  listings,
  onUpgrade,
  onBadge,
  upgradedMessage,
}: {
  listings: T[]
  onUpgrade: (listing: T) => void
  onBadge: (listing: T) => void
  upgradedMessage: string
}) => {
  const handled = useRef(false)

  useEffect(() => {
    if (handled.current) return
    handled.current = true

    const params = new URLSearchParams(window.location.search)
    const upgradeSlug = params.get(DASHBOARD_LISTING_PARAMS.UPGRADE)
    const badgeSlug = params.get(DASHBOARD_LISTING_PARAMS.BADGE)
    if (!upgradeSlug && !badgeSlug && !params.has(UPGRADED_PARAM)) return

    const notice = getUpgradeReturnNotice(params, upgradedMessage)
    if (notice) toast[notice.type](notice.title, notice.description)

    const slug = upgradeSlug ?? badgeSlug
    const listing = slug ? listings.find((item) => item.slug === slug) : undefined
    if (slug && !listing) {
      toast.error("Listing not found", "It may have been deleted or belongs to another account.")
    } else if (listing && upgradeSlug) {
      if (listing.tier === TIER.PREMIUM_PLUS) {
        toast.success("Already on the top plan", "This listing has every upgrade.")
      } else {
        onUpgrade(listing)
      }
    } else if (listing) {
      onBadge(listing)
    }

    for (const key of [
      DASHBOARD_LISTING_PARAMS.UPGRADE,
      DASHBOARD_LISTING_PARAMS.BADGE,
      ...UPGRADE_RETURN_PARAMS,
    ]) {
      params.delete(key)
    }
    const search = params.toString() ? `?${params}` : ""
    window.history.replaceState(null, "", `${window.location.pathname}${search}`)
  }, [listings, onUpgrade, onBadge, upgradedMessage])
}
