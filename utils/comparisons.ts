import type { Metadata } from "next"
import type { PlatformComparison } from "@/types/comparison"
import { buildSocialMetadata, canonicalWithMarkdown } from "@/utils/seo"

// Absolute title: it already names the comparison, so it gets the full 60 characters.
export const buildComparisonMetadata = ({
  metaTitle,
  metaDescription,
  keywords,
  canonicalUrl,
}: PlatformComparison): Metadata => ({
  title: { absolute: metaTitle },
  description: metaDescription,
  keywords,
  alternates: canonicalWithMarkdown(canonicalUrl),
  ...buildSocialMetadata({
    title: metaTitle,
    description: metaDescription,
    url: canonicalUrl,
    absoluteTitle: true,
    type: "article",
  }),
  robots: { index: true, follow: true },
})
