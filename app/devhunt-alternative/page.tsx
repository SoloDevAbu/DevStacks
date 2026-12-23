import type { Metadata } from "next"
import { ComparisonPageView } from "@/components/comparisons/comparison-page-view"
import { DEVHUNT_COMPARISON } from "@/constants/comparisons/devhunt"
import { buildComparisonMetadata } from "@/utils/comparisons"

export const metadata: Metadata = buildComparisonMetadata(DEVHUNT_COMPARISON)

const DevHuntAlternativePage = () => {
  return <ComparisonPageView comparison={DEVHUNT_COMPARISON} />
}

export default DevHuntAlternativePage
