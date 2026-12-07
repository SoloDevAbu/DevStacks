import type { Metadata } from "next"
import { ComparisonPageView } from "@/components/comparisons/comparison-page-view"
import { SCROLLLAUNCH_COMPARISON } from "@/constants/comparisons/scrolllaunch"
import { SITE_CONFIG } from "@/constants/site"

export const metadata: Metadata = {
  title: SCROLLLAUNCH_COMPARISON.metaTitle,
  description: SCROLLLAUNCH_COMPARISON.metaDescription,
  keywords: SCROLLLAUNCH_COMPARISON.keywords,
  alternates: {
    canonical: SCROLLLAUNCH_COMPARISON.canonicalUrl,
    types: {
      "text/markdown": `${SCROLLLAUNCH_COMPARISON.canonicalUrl}.md`,
    },
  },
  openGraph: {
    title: SCROLLLAUNCH_COMPARISON.metaTitle,
    description: SCROLLLAUNCH_COMPARISON.metaDescription,
    url: SCROLLLAUNCH_COMPARISON.canonicalUrl,
    type: "article",
    siteName: SITE_CONFIG.name,
    images: [
      {
        url: SITE_CONFIG.ogImageUrl,
        width: 1200,
        height: 630,
        alt: `${SCROLLLAUNCH_COMPARISON.name} | ${SITE_CONFIG.name}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SCROLLLAUNCH_COMPARISON.metaTitle,
    description: SCROLLLAUNCH_COMPARISON.metaDescription,
    images: [SITE_CONFIG.ogImageUrl],
  },
  robots: {
    index: true,
    follow: true,
  },
}

const ScrollLaunchAlternativePage = () => {
  return <ComparisonPageView comparison={SCROLLLAUNCH_COMPARISON} />
}

export default ScrollLaunchAlternativePage
