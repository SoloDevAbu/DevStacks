import type { Metadata } from "next"
import { ComparisonPageView } from "@/components/comparisons/comparison-page-view"
import { TINYLAUNCH_COMPARISON } from "@/constants/comparisons/tinylaunch"
import { buildComparisonMetadata } from "@/utils/comparisons"

export const metadata: Metadata = buildComparisonMetadata(TINYLAUNCH_COMPARISON)

const TinyLaunchAlternativePage = () => {
  return <ComparisonPageView comparison={TINYLAUNCH_COMPARISON} />
}

export default TinyLaunchAlternativePage
