import type { Metadata } from "next"
import { ComparisonPageView } from "@/components/comparisons/comparison-page-view"
import { UneedDecemberCallout } from "@/components/shared/uneed-december-callout"
import { UNEED_COMPARISON } from "@/constants/comparisons/uneed"
import { getDecemberFreeSlotCallout } from "@/lib/launches/uneed-status"
import { buildComparisonMetadata } from "@/utils/comparisons"

export const revalidate = 3600

export const metadata: Metadata = buildComparisonMetadata(UNEED_COMPARISON)

const UneedAlternativePage = async () => {
  const decemberCallout = await getDecemberFreeSlotCallout()

  return (
    <ComparisonPageView
      comparison={UNEED_COMPARISON}
      topCallout={
        decemberCallout ? (
          <UneedDecemberCallout callout={decemberCallout} />
        ) : undefined
      }
    />
  )
}

export default UneedAlternativePage
