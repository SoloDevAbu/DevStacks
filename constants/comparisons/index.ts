import type { PlatformComparison } from "@/types/comparison"
import { PRODUCT_HUNT_COMPARISON } from "@/constants/comparisons/product-hunt"
import { UNEED_COMPARISON } from "@/constants/comparisons/uneed"
import { MICROLAUNCH_COMPARISON } from "@/constants/comparisons/microlaunch"
import { BETALIST_COMPARISON } from "@/constants/comparisons/betalist"
import { DEVHUNT_COMPARISON } from "@/constants/comparisons/devhunt"
import { CODEHYPE_COMPARISON } from "@/constants/comparisons/codehype"
import { FAZIER_COMPARISON } from "@/constants/comparisons/fazier"
import { SCROLLLAUNCH_COMPARISON } from "@/constants/comparisons/scrolllaunch"
import { TINYLAUNCH_COMPARISON } from "@/constants/comparisons/tinylaunch"
import { PEERLIST_COMPARISON } from "@/constants/comparisons/peerlist"
import { SMOL_LAUNCH_COMPARISON } from "@/constants/comparisons/smol-launch"

export const COMPARISON_AUTHOR_LABEL = "Written by the LaunchNests team"
export const COMPARISON_BIAS_NOTE =
  "We run LaunchNests, so weigh this accordingly"

export const COMPARISONS_REGISTRY: Record<string, PlatformComparison> = {
  producthunt: PRODUCT_HUNT_COMPARISON,
  "product-hunt": PRODUCT_HUNT_COMPARISON,
  "producthunt-alternative": PRODUCT_HUNT_COMPARISON,
  uneed: UNEED_COMPARISON,
  "uneed-alternative": UNEED_COMPARISON,
  microlaunch: MICROLAUNCH_COMPARISON,
  "micro-launch": MICROLAUNCH_COMPARISON,
  "microlaunch-alternative": MICROLAUNCH_COMPARISON,
  betalist: BETALIST_COMPARISON,
  "beta-list": BETALIST_COMPARISON,
  "betalist-alternative": BETALIST_COMPARISON,
  devhunt: DEVHUNT_COMPARISON,
  "dev-hunt": DEVHUNT_COMPARISON,
  "devhunt-alternative": DEVHUNT_COMPARISON,
  codehype: CODEHYPE_COMPARISON,
  "code-hype": CODEHYPE_COMPARISON,
  "codehype-alternative": CODEHYPE_COMPARISON,
  scrolllaunch: SCROLLLAUNCH_COMPARISON,
  "scroll-launch": SCROLLLAUNCH_COMPARISON,
  "scrolllaunch-alternative": SCROLLLAUNCH_COMPARISON,
  tinylaunch: TINYLAUNCH_COMPARISON,
  "tiny-launch": TINYLAUNCH_COMPARISON,
  "tinylaunch-alternative": TINYLAUNCH_COMPARISON,
  fazier: FAZIER_COMPARISON,
  "fazier-alternative": FAZIER_COMPARISON,
  peerlist: PEERLIST_COMPARISON,
  "peerlist-alternative": PEERLIST_COMPARISON,
  smollaunch: SMOL_LAUNCH_COMPARISON,
  "smol-launch": SMOL_LAUNCH_COMPARISON,
  "smollaunch-alternative": SMOL_LAUNCH_COMPARISON,
}

export const getAllComparisons = (): PlatformComparison[] => [
  PRODUCT_HUNT_COMPARISON,
  DEVHUNT_COMPARISON,
  CODEHYPE_COMPARISON,
  SCROLLLAUNCH_COMPARISON,
  TINYLAUNCH_COMPARISON,
  FAZIER_COMPARISON,
  UNEED_COMPARISON,
  MICROLAUNCH_COMPARISON,
  BETALIST_COMPARISON,
  PEERLIST_COMPARISON,
  SMOL_LAUNCH_COMPARISON,
]

export const getComparisonBySlug = (
  slug: string
): PlatformComparison | undefined => {
  const normalized = slug.toLowerCase().trim()
  return Object.hasOwn(COMPARISONS_REGISTRY, normalized)
    ? COMPARISONS_REGISTRY[normalized]
    : undefined
}

export * from "@/constants/comparisons/product-hunt"
export * from "@/constants/comparisons/uneed"
export * from "@/constants/comparisons/microlaunch"
export * from "@/constants/comparisons/betalist"
export * from "@/constants/comparisons/devhunt"
export * from "@/constants/comparisons/codehype"
export * from "@/constants/comparisons/scrolllaunch"
export * from "@/constants/comparisons/tinylaunch"
export * from "@/constants/comparisons/fazier"
export * from "@/constants/comparisons/peerlist"
export * from "@/constants/comparisons/smol-launch"
