import type { Metadata } from "next"
import { ComparisonPageView } from "@/components/comparisons/comparison-page-view"
import { FAZIER_COMPARISON } from "@/constants/comparisons/fazier"
import { SITE_CONFIG } from "@/constants/site"

export const metadata: Metadata = {
  title: FAZIER_COMPARISON.metaTitle,
  description: FAZIER_COMPARISON.metaDescription,
  keywords: FAZIER_COMPARISON.keywords,
  alternates: {
    canonical: FAZIER_COMPARISON.canonicalUrl,
    types: {
      "text/markdown": `${FAZIER_COMPARISON.canonicalUrl}.md`,
    },
  },
  openGraph: {
    title: FAZIER_COMPARISON.metaTitle,
    description: FAZIER_COMPARISON.metaDescription,
    url: FAZIER_COMPARISON.canonicalUrl,
    type: "article",
    siteName: SITE_CONFIG.name,
    images: [
      {
        url: SITE_CONFIG.ogImageUrl,
        width: 1200,
        height: 630,
        alt: `${FAZIER_COMPARISON.name} | ${SITE_CONFIG.name}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: FAZIER_COMPARISON.metaTitle,
    description: FAZIER_COMPARISON.metaDescription,
    images: [SITE_CONFIG.ogImageUrl],
  },
  robots: {
    index: true,
    follow: true,
  },
}

const FazierAlternativePage = () => {
  return <ComparisonPageView comparison={FAZIER_COMPARISON} />
}

export default FazierAlternativePage
