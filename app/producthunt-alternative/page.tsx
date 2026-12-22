import type { Metadata } from "next"
import { ComparisonPageView } from "@/components/comparisons/comparison-page-view"
import { PRODUCT_HUNT_COMPARISON } from "@/constants/comparisons/product-hunt"
import { buildComparisonMetadata } from "@/utils/comparisons"

export const metadata: Metadata = buildComparisonMetadata(PRODUCT_HUNT_COMPARISON)

const ProductHuntAlternativePage = () => {
  return <ComparisonPageView comparison={PRODUCT_HUNT_COMPARISON} />
}

export default ProductHuntAlternativePage
