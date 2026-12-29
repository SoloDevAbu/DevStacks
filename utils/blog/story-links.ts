import { STORY_LINKS_SPONSORED_FROM } from "@/constants/blog"
import { SPONSORED_LINK_REL } from "@/utils/ads/links"
import { LISTING_LINK_REL } from "@/utils/urls"

export const getStoryLinkRel = (createdAt: Date): string =>
  createdAt >= STORY_LINKS_SPONSORED_FROM
    ? SPONSORED_LINK_REL
    : LISTING_LINK_REL
