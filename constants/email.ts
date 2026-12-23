export const RESEND_API_URL = "https://api.resend.com/emails"

// Aliases of the published Resend templates. Subject and body copy live in Resend; edit them there.
export const EMAIL_TEMPLATE = {
  SUBMISSION_RECEIVED: "submission-received",
  SUBMISSION_RECEIVED_FREE: "submission-received-free",
  SUBMISSION_RECEIVED_FREE_SOONER: "submission-received-free-sooner",
  SUBMISSION_APPROVED_LIVE: "submission-approved",
  SUBMISSION_APPROVED_SCHEDULED: "submission-approved-scheduled",
  SUBMISSION_APPROVED_SCHEDULED_SOONER: "submission-approved-scheduled-sooner",
  PAID_LAUNCH_CONFIRMED: "paid-launch-confirmed",
  SUBMISSION_REJECTED: "submission-rejected",
  EDIT_APPROVED: "edit-approved",
  EDIT_REJECTED: "edit-rejected",
  WEEKLY_WINNER: "weekly-winner",
} as const

// The winner emails run before the daily badge check, so a stalled send must not hold it up.
export const WEEKLY_WINNER_EMAIL_TIMEOUT_MS = 10_000

export type EmailTemplate = (typeof EMAIL_TEMPLATE)[keyof typeof EMAIL_TEMPLATE]

export const MODERATION_EMAIL_KIND = {
  SUBMISSION_APPROVED: "submission_approved",
  SUBMISSION_REJECTED: "submission_rejected",
  EDIT_APPROVED: "edit_approved",
  EDIT_REJECTED: "edit_rejected",
} as const

export type ModerationEmailKind =
  (typeof MODERATION_EMAIL_KIND)[keyof typeof MODERATION_EMAIL_KIND]

// Added to the links of emails that offer an earlier paid week. Nothing here may identify a person.
export const EMAIL_OFFER_CAMPAIGN = {
  utm_source: "launchnests",
  utm_medium: "email",
  utm_campaign: "launch_sooner",
} as const

export const EMAIL_OFFER_SOURCE = {
  SUBMISSION: "submission",
  APPROVAL: "approval",
  QUEUED: "queued",
} as const

export type EmailOfferSource =
  (typeof EMAIL_OFFER_SOURCE)[keyof typeof EMAIL_OFFER_SOURCE]

export const EMAIL_FALLBACK = {
  REVIEW_NOTE: "No details were given.",
  LAUNCH_WEEK: "Not scheduled yet",
  FREE_PLAN_SUFFIX: " (free)",
} as const
