import type { Metadata } from "next"
import { ComparisonPageView } from "@/components/comparisons/comparison-page-view"
import { TINYLAUNCH_COMPARISON } from "@/constants/comparisons/tinylaunch"
import { SITE_CONFIG } from "@/constants/site"

export const metadata: Metadata = {
  title: TINYLAUNCH_COMPARISON.metaTitle,
  description: TINYLAUNCH_COMPARISON.metaDescription,
  keywords: TINYLAUNCH_COMPARISON.keywords,
  alternates: {
    canonical: TINYLAUNCH_COMPARISON.canonicalUrl,
    types: {
      "text/markdown": `${TINYLAUNCH_COMPARISON.canonicalUrl}.md`,
    },
  },
  openGraph: {
    title: TINYLAUNCH_COMPARISON.metaTitle,
    description: TINYLAUNCH_COMPARISON.metaDescription,
    url: TINYLAUNCH_COMPARISON.canonicalUrl,
    type: "article",
    siteName: SITE_CONFIG.name,
    images: [
      {
        url: SITE_CONFIG.ogImageUrl,
        width: 1200,
        height: 630,
        alt: `${TINYLAUNCH_COMPARISON.name} | ${SITE_CONFIG.name}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TINYLAUNCH_COMPARISON.metaTitle,
    description: TINYLAUNCH_COMPARISON.metaDescription,
    images: [SITE_CONFIG.ogImageUrl],
  },
  robots: {
    index: true,
    follow: true,
  },
}

const TinyLaunchAlternativePage = () => {
  return <ComparisonPageView comparison={TINYLAUNCH_COMPARISON} />
}

export default TinyLaunchAlternativePage
