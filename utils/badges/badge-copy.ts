import { BADGE_NOTICE, type BadgeNotice } from "@/constants/badges"

interface BadgeNoticeListing {
  status?: string | null
  badgeVerified?: boolean
}

export const getBadgeNotice = ({
  status,
  badgeVerified,
}: BadgeNoticeListing): BadgeNotice | null =>
  status === "approved" && !badgeVerified ? BADGE_NOTICE : null
