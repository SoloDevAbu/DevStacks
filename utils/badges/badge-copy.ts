import {
  BADGE_CHECK,
  BADGE_CHECK_MESSAGES,
  BADGE_DIALOG_COPY,
  BADGE_NOTICE,
  PAID_BADGE_CHECK_MESSAGES,
  type BadgeCheckOutcome,
  type BadgeDialogCopy,
  type BadgeNotice,
} from "@/constants/badges"
import { isPaidTier } from "@/constants/plans"

interface BadgeNoticeListing {
  tier?: string | null
  status?: string | null
  badgeVerified?: boolean
  badgeCheckFailures?: number
}

export const getBadgeNotice = ({
  tier,
  status,
  badgeVerified,
  badgeCheckFailures = 0,
}: BadgeNoticeListing): BadgeNotice | null => {
  if (status !== "approved") return null

  const isHealthy = Boolean(badgeVerified) && badgeCheckFailures === 0
  if (isPaidTier(tier)) return isHealthy ? null : BADGE_NOTICE.PAID
  if (isHealthy) return BADGE_NOTICE.ACTIVE
  if (badgeVerified) return BADGE_NOTICE.AT_RISK

  return badgeCheckFailures >= BADGE_CHECK.MAX_FAILURES
    ? BADGE_NOTICE.LOST
    : BADGE_NOTICE.AVAILABLE
}

// `undefined` means the plan has not loaded yet, so nothing is claimed about the link.
export const getBadgeDialogCopy = (tier?: string | null): BadgeDialogCopy => {
  if (tier === undefined) return BADGE_DIALOG_COPY.UNKNOWN
  return isPaidTier(tier) ? BADGE_DIALOG_COPY.PAID : BADGE_DIALOG_COPY.FREE
}

export const getBadgeCheckMessage = (
  outcome: BadgeCheckOutcome,
  tier?: string | null
) =>
  (isPaidTier(tier) ? PAID_BADGE_CHECK_MESSAGES[outcome] : undefined) ??
  BADGE_CHECK_MESSAGES[outcome]
