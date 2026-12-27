export const SUBMISSION_STATUS = {
  PENDING: "pending",
  APPROVED: "approved",
  REJECTED: "rejected",
} as const

export type SubmissionStatus =
  (typeof SUBMISSION_STATUS)[keyof typeof SUBMISSION_STATUS]

export const SUBMISSION_STATUSES = Object.values(SUBMISSION_STATUS) as [
  SubmissionStatus,
  ...SubmissionStatus[],
]

// "all" is stripped from URLs by buildPageHref, so the admin filters use "any".
export const ADMIN_FILTER_ANY = "any"

export const SUBMISSION_STATUS_FILTER_ALL = ADMIN_FILTER_ANY

export type SubmissionStatusFilter =
  | SubmissionStatus
  | typeof SUBMISSION_STATUS_FILTER_ALL

export const SUBMISSION_STATUS_LABEL: Record<SubmissionStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
}

export const REVISION_ACTION = {
  APPROVE: "approve",
  REJECT: "reject",
} as const

export type RevisionAction =
  (typeof REVISION_ACTION)[keyof typeof REVISION_ACTION]

export const REVIEW_NOTE_MIN_LENGTH = 5
export const REVIEW_NOTE_MAX_LENGTH = 1000
export const REVIEW_NOTE_MAX_POINTS = 10
export const REVIEW_NOTE_POINT_MAX_LENGTH = 200
export const REVIEW_NOTE_POINT_PREFIX = "- "

export const REJECTION_REASON_PRESETS = [
  "The website is missing, broken or doesn't load.",
  "The logo or screenshots are missing, low quality or don't show the product.",
  "The tagline or description is unclear, too promotional or reads as spam.",
  "This is a duplicate of a listing that already exists.",
  "It isn't a product or tool launch (e.g. a blog, agency or service page).",
  "The category or tags don't match what the product does.",
  "Links in the description are broken or point somewhere unrelated.",
  "The content breaks our listing policy (NSFW, gambling, scams or similar).",
] as const

export const ADMIN_PAGE_SIZE = 25

export const LISTING_EDIT_MESSAGE = {
  APPLIED: "Changes saved. Redirecting…",
  QUEUED:
    "Changes sent for review. Your current listing stays live until an admin approves them. Redirecting…",
  PENDING_EDIT:
    "You have changes waiting for review. They're shown below; saving again updates the same request.",
  PENDING_LISTING: "This listing is waiting for review. Edits apply straight away.",
  REJECTED_LISTING: "This listing wasn't approved. Saving your edits resubmits it for review.",
  REJECTED_EDIT: "Your last edit request wasn't approved.",
  RESUBMIT: "Resubmit for review",
  RESUBMITTED: "Resubmitted. A reviewer will look at it again shortly. Redirecting…",
} as const

export const LISTING_STATUS_MESSAGE = {
  REJECTED: "Not approved yet. Fix these points, then resubmit:",
  REJECTED_EDIT: "Your last edit wasn't approved. The live version is unchanged:",
  PENDING: "In review. A human checks every listing before it goes live.",
  AWAITING_PAYMENT:
    "Waiting for payment. It has no launch date and won't be reviewed until you pay or pick a free week.",
  PENDING_EDIT: "Edit in review. The live version stays up until it's approved.",
  SCHEDULED: "Approved and scheduled. Not live yet; it goes live",
  PENDING_SCHEDULED: "Booked to go live",
  FIX_AND_RESUBMIT: "Fix & resubmit",
  EDIT_AGAIN: "Edit again",
} as const

export const DASHBOARD_STATUS_FILTER = {
  ALL: "all",
  ...SUBMISSION_STATUS,
} as const

export type DashboardStatusFilter =
  (typeof DASHBOARD_STATUS_FILTER)[keyof typeof DASHBOARD_STATUS_FILTER]
