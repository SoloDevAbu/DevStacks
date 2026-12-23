import type { Metadata } from "next"
import { ComparisonPageView } from "@/components/comparisons/comparison-page-view"
import { SMOL_LAUNCH_COMPARISON } from "@/constants/comparisons/smol-launch"
import { buildComparisonMetadata } from "@/utils/comparisons"

export const metadata: Metadata = buildComparisonMetadata(
  SMOL_LAUNCH_COMPARISON
)

const SmolLaunchAlternativePage = () => {
  return <ComparisonPageView comparison={SMOL_LAUNCH_COMPARISON} />
}

export default SmolLaunchAlternativePage
