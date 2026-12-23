import type { Metadata } from "next"
import { ComparisonPageView } from "@/components/comparisons/comparison-page-view"
import { FAZIER_COMPARISON } from "@/constants/comparisons/fazier"
import { buildComparisonMetadata } from "@/utils/comparisons"

export const metadata: Metadata = buildComparisonMetadata(FAZIER_COMPARISON)

const FazierAlternativePage = () => {
  return <ComparisonPageView comparison={FAZIER_COMPARISON} />
}

export default FazierAlternativePage
