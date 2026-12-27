export const SPONSORED_LINK_REL = "sponsored noopener noreferrer"

export const getAdClickUrl = (adId: string): string => `/api/ads/${adId}/click`
