export const MAX_FREE_LAUNCHES_PER_WEEK = 25
export const LAUNCH_HORIZON_WEEKS = 8
// A launch waits until its week starts. Paid launches don't count towards this.
export const MAX_FREE_LAUNCHES_WAITING = 3

// An earlier paid week is suggested only this long before it starts, because a pending listing still
// needs a human review. Buyers can still pick a closer week themselves.
export const SOONER_OFFER_MIN_LEAD_HOURS = 48

// After a maker opens a checkout, the listing stays free until the payment is confirmed. No offer is
// made this long, so nobody is asked to pay twice.
export const SOONER_OFFER_CHECKOUT_PAUSE_MINUTES = 60

export const LAUNCH_ITEM_TYPE = {
  TOOL: "tool",
  PRODUCT: "product",
} as const

export type LaunchItemType =
  (typeof LAUNCH_ITEM_TYPE)[keyof typeof LAUNCH_ITEM_TYPE]

// "cancelled" means the launch holds no spot. A listing that isn't deleted has it only while it awaits
// payment, from "Pay & launch" until the payment arrives or its maker books a free week instead.
export const LAUNCH_STATUS = {
  SCHEDULED: "scheduled",
  LIVE: "live",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
} as const

export type LaunchStatus = (typeof LAUNCH_STATUS)[keyof typeof LAUNCH_STATUS]
export const LAUNCH_ARCHIVE_FIRST_YEAR = 2024
export const LAUNCH_WEEKS_PRERENDERED = 8
export const LAUNCH_NAV_FUTURE_WEEKS = 5

// Where a buyer chose a week or clicked to pay, reported with launch funnel events.
export const LAUNCH_FUNNEL_PLACE = {
  SUBMIT_DIALOG: "submit_dialog",
  LAUNCH_RESULT: "launch_result",
  DASHBOARD: "dashboard",
  PRICING: "pricing",
  AFTER_SUBMIT: "after_submit",
} as const

export type LaunchFunnelPlace =
  (typeof LAUNCH_FUNNEL_PLACE)[keyof typeof LAUNCH_FUNNEL_PLACE]
