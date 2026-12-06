import { NextResponse } from "next/server"
import { isApprovedListing, hasLaunched } from "@/lib/catalog/visibility"

interface GuardableListing {
  id: string
  status?: string | null
  isDeleted?: boolean | null
  launchYear?: number | null
  launchWeek?: number | null
}

export const getViewOnlyGuardError = (
  listing: GuardableListing | null | undefined,
  notFoundLabel: string
): NextResponse | null => {
  if (!listing || !isApprovedListing(listing)) {
    return NextResponse.json({ error: `${notFoundLabel} not found` }, { status: 404 })
  }

  if (!hasLaunched(listing)) {
    return NextResponse.json(
      {
        error: `This launch is scheduled for Week ${listing.launchWeek}, ${listing.launchYear} and is currently view-only.`,
      },
      { status: 403 }
    )
  }

  return null
}
