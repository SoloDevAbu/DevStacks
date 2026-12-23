import { PAID_ONLY_LISTING_FIELDS, isPaidTier } from "@/constants/plans"
import { FREE_IMAGE_LIMIT } from "@/constants/submit"
import type {
  EditedListing,
  ListingUpdateResult,
} from "@/lib/api/listing-update"
import type { PendingLaunch } from "@/utils/submit/pending-launch"

export const PREMIUM_FIELDS_RETRY_MS = 3_000
export const PREMIUM_FIELDS_MAX_RETRIES = 20

export interface ListingFaq {
  question: string
  answer: string
}

type TextField = (typeof PAID_ONLY_LISTING_FIELDS)[number]

export type PremiumFields = Partial<Record<TextField, string | null>> & {
  faqs?: ListingFaq[]
  images?: string[]
}

export type ListingPremiumFields = PremiumFields & { tier?: string | null }

const hasText = (value?: string | null): value is string =>
  Boolean(value?.trim())

const hasAnyField = (fields: PremiumFields) => Object.keys(fields).length > 0

export const isSameList = (a: string[], b: string[]) =>
  a.length === b.length && a.every((item, index) => item === b[index])

// What a free save leaves out of the listing: only fields that were filled in, or null if none were.
export const getDroppedFields = (
  fields: PremiumFields
): PremiumFields | null => {
  const dropped: PremiumFields = {}
  PAID_ONLY_LISTING_FIELDS.forEach((field) => {
    if (hasText(fields[field])) dropped[field] = fields[field]
  })
  if (fields.faqs?.length) dropped.faqs = fields.faqs
  if (fields.images && fields.images.length > FREE_IMAGE_LIMIT) {
    dropped.images = fields.images
  }
  return hasAnyField(dropped) ? dropped : null
}

// The stored copy is older than anything on the listing, so it only fills gaps. A free save keeps
// the first screenshots; if they are no longer the same, the maker has changed them since.
export const getFieldsToRestore = (
  stored: PremiumFields,
  listing: PremiumFields
): PremiumFields => {
  const missing: PremiumFields = {}
  PAID_ONLY_LISTING_FIELDS.forEach((field) => {
    if (hasText(stored[field]) && !hasText(listing[field])) {
      missing[field] = stored[field]
    }
  })
  if (stored.faqs?.length && !listing.faqs?.length) missing.faqs = stored.faqs
  if (
    stored.images &&
    isSameList(listing.images ?? [], stored.images.slice(0, FREE_IMAGE_LIMIT))
  ) {
    missing.images = stored.images
  }
  return missing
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
    getListing: (launch: PendingLaunch) => Promise<ListingPremiumFields>
    updateListing: (
      launch: PendingLaunch,
      fields: PremiumFields
    ) => Promise<ListingUpdateResult<Pick<EditedListing, "tier">>>
  }
): Promise<{ restored: PremiumFields; revisionPending: boolean }> => {
  const listing = await getListing(launch)
  if (!isPaidTier(listing.tier)) throw new PlanNotActiveError()

  const fields = getFieldsToRestore(launch.premiumFields, listing)
  if (!hasAnyField(fields)) return { restored: fields, revisionPending: false }

  const { item, revisionPending } = await updateListing(launch, fields)
  if (!isPaidTier(item.tier)) throw new PlanNotActiveError()
  return { restored: fields, revisionPending }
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
