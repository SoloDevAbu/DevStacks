import type { Metadata } from "next"
import { ComparisonPageView } from "@/components/comparisons/comparison-page-view"
import { CODEHYPE_COMPARISON } from "@/constants/comparisons/codehype"
import { buildComparisonMetadata } from "@/utils/comparisons"

export const metadata: Metadata = buildComparisonMetadata(CODEHYPE_COMPARISON)

const CodeHypeAlternativePage = () => {
  return <ComparisonPageView comparison={CODEHYPE_COMPARISON} />
}

export default CodeHypeAlternativePage
