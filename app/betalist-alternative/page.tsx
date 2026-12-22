import type { Metadata } from "next"
import { ComparisonPageView } from "@/components/comparisons/comparison-page-view"
import { BETALIST_COMPARISON } from "@/constants/comparisons/betalist"
import { buildComparisonMetadata } from "@/utils/comparisons"

export const metadata: Metadata = buildComparisonMetadata(BETALIST_COMPARISON)

const BetaListAlternativePage = () => {
  return <ComparisonPageView comparison={BETALIST_COMPARISON} />
}

export default BetaListAlternativePage
