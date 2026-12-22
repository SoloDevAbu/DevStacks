export const MAX_FREE_LAUNCHES_PER_WEEK = 25
export const LAUNCH_HORIZON_WEEKS = 8
// How far ahead a listing awaiting payment may be parked when its chosen week has no free spot.
export const CHECKOUT_FALLBACK_HORIZON_WEEKS = 26

export const LAUNCH_ITEM_TYPE = {
  TOOL: "tool",
  PRODUCT: "product",
} as const

export type LaunchItemType =
  (typeof LAUNCH_ITEM_TYPE)[keyof typeof LAUNCH_ITEM_TYPE]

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
