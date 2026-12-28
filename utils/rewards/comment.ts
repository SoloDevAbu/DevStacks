import { createHash } from "node:crypto"
import { SHARED_HOSTS } from "@/constants/rewards"
import { getCleanDomain, normalizeCanonicalUrl } from "@/utils/urls"

// Padding with spaces doesn't make a comment longer.
export const getCommentLength = (body: string): number =>
  body.replace(/\s+/g, " ").trim().length

// Case, spacing and punctuation don't make a copied comment a new one.
export const hashComment = (body: string): string =>
  createHash("sha256")
    .update(
      body
        .normalize("NFKC")
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .trim()
    )
    .digest("hex")

export const getSiteKey = (websiteUrl: string): string => {
  const domain = getCleanDomain(websiteUrl)
  return domain && !SHARED_HOSTS.includes(domain)
    ? domain
    : normalizeCanonicalUrl(websiteUrl)
}
