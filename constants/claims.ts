export const CLAIM_REASON = {
  OWNERSHIP_CLAIM: "ownership_claim",
  UNAUTHORIZED_LISTING: "unauthorized_listing",
  DUPLICATE: "duplicate",
} as const

export type ClaimReason = (typeof CLAIM_REASON)[keyof typeof CLAIM_REASON]

export const CLAIM_REASONS: readonly ClaimReason[] = [
  CLAIM_REASON.OWNERSHIP_CLAIM,
  CLAIM_REASON.UNAUTHORIZED_LISTING,
  CLAIM_REASON.DUPLICATE,
]

export const CLAIM_REASON_LABEL: Record<ClaimReason, string> = {
  [CLAIM_REASON.OWNERSHIP_CLAIM]: "I own this website & want to claim ownership",
  [CLAIM_REASON.UNAUTHORIZED_LISTING]: "Unauthorized or impersonating listing",
  [CLAIM_REASON.DUPLICATE]: "Duplicate listing",
}

export const CLAIM_STATUS = {
  PENDING: "pending",
  RESOLVED: "resolved",
  DISMISSED: "dismissed",
} as const

export type ClaimStatus = (typeof CLAIM_STATUS)[keyof typeof CLAIM_STATUS]

export const CLAIM_STATUSES: readonly ClaimStatus[] = [
  CLAIM_STATUS.PENDING,
  CLAIM_STATUS.RESOLVED,
  CLAIM_STATUS.DISMISSED,
]

export const CLAIM_STATUS_LABEL: Record<ClaimStatus, string> = {
  [CLAIM_STATUS.PENDING]: "Pending",
  [CLAIM_STATUS.RESOLVED]: "Resolved",
  [CLAIM_STATUS.DISMISSED]: "Dismissed",
}

export const CLAIM_RESOLUTION_ACTION = {
  TRANSFER_OWNERSHIP: "transfer_ownership",
  REMOVE_LISTING: "remove_listing",
  DISMISS: "dismiss",
} as const

export type ClaimResolutionAction =
  (typeof CLAIM_RESOLUTION_ACTION)[keyof typeof CLAIM_RESOLUTION_ACTION]

export const CLAIM_TRANSFER_TARGET = {
  ACCOUNT: "account",
  CONTACT_EMAIL: "contact_email",
} as const

export type ClaimTransferTarget =
  (typeof CLAIM_TRANSFER_TARGET)[keyof typeof CLAIM_TRANSFER_TARGET]

export const LISTING_URL_CONFLICT_CODE = "URL_ALREADY_EXISTS"
