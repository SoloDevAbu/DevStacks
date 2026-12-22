import {
  BADGE_ALT_TEXT,
  BADGE_DIMENSIONS,
  BADGE_STYLE,
  type BadgeStyle,
} from "@/constants/badges"
import { isPaidTier } from "@/constants/plans"
import type { ListingKind } from "@/db/queries/badges/badge-listings"
import type { WeeklyPlacement } from "@/lib/badges/weekly-placement"
import { getListingPath, toAbsoluteUrl } from "@/utils/urls"

export interface BadgeEmbed {
  slug: string
  type: ListingKind
  style: BadgeStyle
  // Without a placement the ranked style is treated as the plain card, as the image route does.
  placement?: WeeklyPlacement | null
}

// The maker's own choice wins, unless it is a rank the listing does not (or no longer) hold.
export const resolveBadgeStyle = (
  chosenStyle: BadgeStyle | null,
  placement?: WeeklyPlacement | null
): BadgeStyle => {
  if (!placement) {
    return chosenStyle && chosenStyle !== BADGE_STYLE.RANKED
      ? chosenStyle
      : BADGE_STYLE.CARD
  }
  return chosenStyle ?? BADGE_STYLE.RANKED
}

const getListingUrl = ({ slug, type }: BadgeEmbed) =>
  toAbsoluteUrl(getListingPath({ itemKind: type, slug }))

export const getBadgeAltText = ({ style, placement }: BadgeEmbed) =>
  style === BADGE_STYLE.RANKED && placement
    ? `#${placement.rank} of Week ${placement.week}, ${placement.year} on LaunchNests`
    : BADGE_ALT_TEXT

export const getBadgeImageUrl = ({ slug, type, style, placement }: BadgeEmbed) =>
  toAbsoluteUrl(
    `/api/badge/${slug}?style=${resolveBadgeStyle(style, placement)}&type=${type}`
  )

export const getBadgeHtml = (badge: BadgeEmbed) => {
  const { width, height } =
    BADGE_DIMENSIONS[resolveBadgeStyle(badge.style, badge.placement)]

  return `<a href="${getListingUrl(badge)}" target="_blank" rel="noopener">
  <img src="${getBadgeImageUrl(badge)}" alt="${getBadgeAltText(badge)}" width="${width}" height="${height}" />
</a>`
}

export const getBadgeMarkdown = (badge: BadgeEmbed) =>
  `[![${getBadgeAltText(badge)}](${getBadgeImageUrl(badge)})](${getListingUrl(badge)})`

// The shield is made for a GitHub README, every other style for a web page.
export const getBadgeSnippet = (badge: BadgeEmbed) =>
  badge.style === BADGE_STYLE.SHIELD
    ? getBadgeMarkdown(badge)
    : getBadgeHtml(badge)

const FREE_LINK_RULE =
  ' Do not add rel="nofollow", "ugc" or "sponsored".'

export const getBadgeAiPrompt = (badge: BadgeEmbed, tier?: string | null) => {
  if (badge.style === BADGE_STYLE.SHIELD) {
    return `Add the LaunchNests featured badge to our GitHub README.md (e.g. near the top header or badges section).

Here is the Markdown embed code to insert:
${getBadgeMarkdown(badge)}`
  }

  return `Add the LaunchNests featured badge to our landing page (e.g. in the footer or social proof section).
Keep it as a plain link in the server-rendered HTML.${isPaidTier(tier) ? " The badge is optional, so only place it where it fits the page." : FREE_LINK_RULE}

Here is the HTML embed code to insert:
${getBadgeHtml(badge)}

Style it cleanly matching our site design.`
}
