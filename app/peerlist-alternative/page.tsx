import type { Metadata } from "next"
import { ComparisonPageView } from "@/components/comparisons/comparison-page-view"
import { PEERLIST_COMPARISON } from "@/constants/comparisons/peerlist"
import { buildComparisonMetadata } from "@/utils/comparisons"

export const metadata: Metadata = buildComparisonMetadata(PEERLIST_COMPARISON)

const PeerlistAlternativePage = () => {
  return <ComparisonPageView comparison={PEERLIST_COMPARISON} />
}

export default PeerlistAlternativePage
