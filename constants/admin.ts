import { ROUTES } from "@/constants/routes"
import { ADMIN_FILTER_ANY } from "@/constants/moderation"
import type { RefundDueKind } from "@/constants/payments"

export const ADMIN_AUDIT_ACTION = {
  SUBMISSION_APPROVED: "submission.approved",
  SUBMISSION_REJECTED: "submission.rejected",
  SUBMISSION_RESET: "submission.reset",
  REVISION_APPROVED: "revision.approved",
  REVISION_REJECTED: "revision.rejected",
  CLAIM_RESOLVED: "claim.resolved",
  CLAIM_DISMISSED: "claim.dismissed",
  OWNERSHIP_TRANSFERRED: "claim.ownership_transferred",
  BLOG_REGENERATED: "blog.regenerated",
  BLOG_PUBLISHED: "blog.published",
  BLOG_HELD: "blog.moved_to_review",
  INDEXNOW_SUBMITTED: "indexnow.submitted",
  AD_STATUS_CHANGED: "ad.status_changed",
  REFUND_MARK_CLOSED: "payment.refund_mark_closed",
  REWARD_APPROVED: "reward.approved",
  REWARD_DECLINED: "reward.declined",
  COMMENT_REMOVED: "comment.removed",
} as const

export type AdminAuditAction =
  (typeof ADMIN_AUDIT_ACTION)[keyof typeof ADMIN_AUDIT_ACTION]

export const ADMIN_AUDIT_TARGET = {
  TOOL: "tool",
  PRODUCT: "product",
  REVISION: "revision",
  CLAIM: "claim",
  BLOG: "blog",
  AD: "ad",
  PAYMENT: "payment",
  PATHS: "paths",
  REWARD: "reward",
  COMMENT: "comment",
} as const

export type AdminAuditTarget =
  (typeof ADMIN_AUDIT_TARGET)[keyof typeof ADMIN_AUDIT_TARGET]

export const ADMIN_NAV_COUNT_KEY = {
  SUBMISSIONS: "submissions",
  STORIES: "stories",
  EDITS: "edits",
  CLAIMS: "claims",
  REWARDS: "rewards",
} as const

export type AdminNavCountKey =
  (typeof ADMIN_NAV_COUNT_KEY)[keyof typeof ADMIN_NAV_COUNT_KEY]

export interface AdminNavItem {
  label: string
  href: string
  countKey?: AdminNavCountKey
}

export interface AdminNavSection {
  label: string
  items: readonly AdminNavItem[]
}

export const ADMIN_NAV: readonly AdminNavSection[] = [
  {
    label: "Moderation",
    items: [
      { label: "Overview", href: ROUTES.ADMIN },
      {
        label: "Submissions",
        href: ROUTES.ADMIN_SUBMISSIONS,
        countKey: ADMIN_NAV_COUNT_KEY.SUBMISSIONS,
      },
      {
        label: "Launch stories",
        href: ROUTES.ADMIN_STORIES,
        countKey: ADMIN_NAV_COUNT_KEY.STORIES,
      },
      { label: "Edit requests", href: ROUTES.ADMIN_EDITS, countKey: ADMIN_NAV_COUNT_KEY.EDITS },
      { label: "Claims", href: ROUTES.ADMIN_CLAIMS, countKey: ADMIN_NAV_COUNT_KEY.CLAIMS },
      {
        label: "Rewards & comments",
        href: ROUTES.ADMIN_REWARDS,
        countKey: ADMIN_NAV_COUNT_KEY.REWARDS,
      },
      { label: "Launches", href: ROUTES.ADMIN_LAUNCHES },
    ],
  },
  {
    label: "Revenue",
    items: [
      { label: "Payments", href: ROUTES.ADMIN_PAYMENTS },
      { label: "Ads", href: ROUTES.ADMIN_ADS },
      { label: "Why free?", href: ROUTES.ADMIN_FREE_REASONS },
    ],
  },
  {
    label: "System",
    items: [{ label: "Audit log", href: ROUTES.ADMIN_AUDIT }],
  },
]

export const ADMIN_PAYMENT_STATUS_OPTIONS = [
  { value: ADMIN_FILTER_ANY, label: "All" },
  { value: "succeeded", label: "Succeeded" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
  { value: "cancelled", label: "Cancelled" },
] as const

export const ADMIN_REFUND_DUE_VALUE = "due"

export const ADMIN_PAYMENT_REFUND_OPTIONS = [
  { value: ADMIN_FILTER_ANY, label: "All payments" },
  { value: ADMIN_REFUND_DUE_VALUE, label: "Refund needed" },
] as const

export const REFUND_DUE_LABEL: Record<RefundDueKind, string> = {
  refund: "Refund needed",
  check: "Check refund",
}

export const ADMIN_PAYMENT_TYPE_OPTIONS = [
  { value: ADMIN_FILTER_ANY, label: "All types" },
  { value: "listing", label: "Listings" },
  { value: "ad", label: "Ads" },
] as const

export const ADMIN_AD_STATUS_OPTIONS = [
  { value: ADMIN_FILTER_ANY, label: "All" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "pending_payment", label: "Awaiting payment" },
  { value: "expired", label: "Expired" },
  { value: "rejected", label: "Rejected" },
] as const
