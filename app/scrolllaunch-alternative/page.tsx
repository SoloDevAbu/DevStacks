import type { Metadata } from "next"
import { ComparisonPageView } from "@/components/comparisons/comparison-page-view"
import { SCROLLLAUNCH_COMPARISON } from "@/constants/comparisons/scrolllaunch"
import { buildComparisonMetadata } from "@/utils/comparisons"

export const metadata: Metadata = buildComparisonMetadata(SCROLLLAUNCH_COMPARISON)

const ScrollLaunchAlternativePage = () => {
  return <ComparisonPageView comparison={SCROLLLAUNCH_COMPARISON} />
}

export default ScrollLaunchAlternativePage
