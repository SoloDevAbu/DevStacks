export const BADGE_STYLE = {
  CARD: "card",
  DARK: "dark",
  RANKED: "ranked",
  SHIELD: "shield",
} as const

export type BadgeStyle = (typeof BADGE_STYLE)[keyof typeof BADGE_STYLE]

export const BADGE_STYLE_OPTIONS: ReadonlyArray<{
  value: BadgeStyle
  label: string
}> = [
  { value: BADGE_STYLE.CARD, label: "Light Card" },
  { value: BADGE_STYLE.DARK, label: "Dark Card" },
  { value: BADGE_STYLE.RANKED, label: "Weekly Rank" },
  { value: BADGE_STYLE.SHIELD, label: "GitHub Shield" },
]

export const BADGE_TOP_PLACEMENTS = 3

// Must match the SVG sizes drawn in app/api/badge/[slug]/route.ts.
export const BADGE_DIMENSIONS: Record<
  BadgeStyle,
  { width: number; height: number }
> = {
  card: { width: 216, height: 54 },
  dark: { width: 216, height: 54 },
  ranked: { width: 232, height: 54 },
  shield: { width: 190, height: 20 },
}

export const BADGE_ALT_TEXT = "Featured on LaunchNests"

// Late votes can change the rank after the code is pasted, so only the image names the number.
export const RANKED_BADGE_ALT_TEXT = `Weekly top ${BADGE_TOP_PLACEMENTS} launch on LaunchNests`

const HOUR_SECONDS = 60 * 60

// A changed rank passes through up to three copies: the stored weekly ranking (refreshed when the
// image is drawn), the shared copy of the image, and the visitor's browser. Six hours for each, plus
// six more while the browser revalidates, keeps the total at 24 hours for a badge that is being seen.
export const BADGE_IMAGE_CACHE = {
  FRESH_SECONDS: 6 * HOUR_SECONDS,
  STALE_SECONDS: 6 * HOUR_SECONDS,
} as const

// The re-check (CRON.BADGE_CHECK) runs daily and only picks up listings past INTERVAL_DAYS, which
// spreads the outbound fetches instead of checking every badge in one run.
export const BADGE_CHECK = {
  INTERVAL_DAYS: 7,
  BATCH_SIZE: 40,
  CONCURRENCY: 5,
  MAX_FAILURES: 2,
  TIMEOUT_MS: 8000,
  USER_AGENT:
    "Mozilla/5.0 (compatible; LaunchNests-BadgeBot/1.0; +https://www.launchnests.com)",
} as const

export const BADGE_CHECK_OUTCOME = {
  ACTIVE: "active",
  NOT_FOLLOWED: "not_followed",
  MISSING: "missing",
  WRONG_SITE: "wrong_site",
  INCONCLUSIVE: "inconclusive",
} as const

export type BadgeCheckOutcome =
  (typeof BADGE_CHECK_OUTCOME)[keyof typeof BADGE_CHECK_OUTCOME]

export const BADGE_CHECK_MESSAGES: Record<BadgeCheckOutcome, string> = {
  active: "Badge verified. Your Visit link is now Do-Follow.",
  not_followed:
    "We found the link, but it is marked nofollow, ugc or sponsored, or the page blocks crawlers. Remove that and try again.",
  missing:
    "We could not find a link to your listing in that page's HTML. Publish the snippet and try again.",
  wrong_site: "The badge must be on the website set on your listing.",
  inconclusive:
    "Your site blocked our check or did not respond. Allow LaunchNests-BadgeBot and try again.",
}

// A paid Visit link is Do-Follow with or without a badge, so these must not suggest otherwise.
export const PAID_BADGE_CHECK_MESSAGES: Partial<
  Record<BadgeCheckOutcome, string>
> = {
  active:
    "Badge verified, thank you. Your Visit link is Do-Follow with or without it.",
  not_followed:
    "We found the link, but it is marked nofollow, ugc or sponsored, or the page blocks crawlers, so we can't verify the badge. Your Visit link stays Do-Follow either way.",
}

export interface BadgeDialogCopy {
  description: string
  embedHint: string
  shieldNote: string
}

export const BADGE_DIALOG_COPY = {
  FREE: {
    description:
      "Paste the badge on your site and verify it. Your Visit link is Do-Follow while the badge stays live.",
    embedHint:
      "Paste this into your website, publish, then verify. Keep it on that page: we re-check weekly, and your Visit link stays Do-Follow while the badge is live.",
    shieldNote:
      "GitHub marks README links as nofollow, so the shield does not make your Visit link Do-Follow. Use a card badge on your website for that.",
  },
  PAID: {
    description:
      "The badge is optional. Your Visit link is permanently Do-Follow, with or without it.",
    embedHint:
      "Paste this into your website, publish, then verify. You can remove it at any time without changing your Visit link.",
    shieldNote:
      "GitHub marks README links as nofollow. Your Visit link on LaunchNests stays Do-Follow either way.",
  },
  // Shown until the listing's plan has loaded.
  UNKNOWN: {
    description: "Paste the badge on your site, then verify it.",
    embedHint: "Paste this into your website, publish, then verify.",
    shieldNote: "GitHub marks README links as nofollow.",
  },
} as const satisfies Record<string, BadgeDialogCopy>

export const BADGE_NOTICE = {
  ACTIVE: {
    tone: "active",
    title: "Badge active",
    body: "Your Visit link is Do-Follow. We re-check your page every week.",
    action: "View badge",
  },
  AT_RISK: {
    tone: "warning",
    title: "Badge not found",
    body: "Your last weekly check failed. Restore the badge before the next check, or your Visit link goes back to nofollow.",
    action: "Check again",
  },
  LOST: {
    tone: "warning",
    title: "Badge removed",
    body: "We could not find your badge on two weekly checks, so your Visit link is nofollow again. Add it back to restore Do-Follow.",
    action: "Get badge",
  },
  AVAILABLE: {
    tone: "available",
    title: "Your Visit link is nofollow",
    body: "Add the LaunchNests badge to your website to make it Do-Follow while the badge stays live.",
    action: "Get badge",
  },
  PAID: {
    tone: "available",
    title: "Show where you launched",
    body: "The LaunchNests badge is optional. Your Do-Follow link is permanent either way.",
    action: "Get badge",
  },
} as const

export type BadgeNotice = (typeof BADGE_NOTICE)[keyof typeof BADGE_NOTICE]
