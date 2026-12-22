import type { Metadata } from "next"
import { ComparisonPageView } from "@/components/comparisons/comparison-page-view"
import { MICROLAUNCH_COMPARISON } from "@/constants/comparisons/microlaunch"
import { buildComparisonMetadata } from "@/utils/comparisons"

export const metadata: Metadata = buildComparisonMetadata(MICROLAUNCH_COMPARISON)

const MicroLaunchAlternativePage = () => {
  return <ComparisonPageView comparison={MICROLAUNCH_COMPARISON} />
}

export default MicroLaunchAlternativePage
