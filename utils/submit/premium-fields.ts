import { isPaidTier } from "@/constants/plans"
import type { ListingUpdateResult } from "@/lib/api/listing-update"
import type { PendingLaunch } from "@/utils/submit/pending-launch"

export const PREMIUM_FIELDS_RETRY_MS = 3_000
export const PREMIUM_FIELDS_MAX_RETRIES = 20

interface ListingWithTier {
  tier?: string | null
}

export class PlanNotActiveError extends Error {
  constructor() {
    super("The paid plan is not active on this listing yet.")
    this.name = "PlanNotActiveError"
  }
}

// The server drops paid-only fields sent to a Free listing and still answers 200. So the fields go
// out only once the plan is active, and count as saved only if the answer shows a paid plan.
export const savePremiumFields = async (
  launch: PendingLaunch,
  {
    getListing,
    updateListing,
  }: {
    getListing: (id: string) => Promise<ListingWithTier | undefined>
    updateListing: (launch: PendingLaunch) => Promise<ListingUpdateResult>
  }
): Promise<void> => {
  const listing = await getListing(launch.id)
  if (!isPaidTier(listing?.tier)) throw new PlanNotActiveError()

  const { item } = await updateListing(launch)
  if (!isPaidTier((item as ListingWithTier | null)?.tier))
    throw new PlanNotActiveError()
}

const isRejectedRequest = (error: unknown): boolean => {
  const status = (error as { status?: number } | null)?.status
  return status !== undefined && status >= 400 && status < 500 && status !== 429
}

export const shouldRetryPremiumFields = (
  failureCount: number,
  error: unknown
): boolean =>
  failureCount < PREMIUM_FIELDS_MAX_RETRIES && !isRejectedRequest(error)
