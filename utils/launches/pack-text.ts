import { PLANS, type Tier } from "@/constants/plans"

interface PackLaunches {
  tier: Tier
  left: number
  isReward: boolean
}

// A free launch that comments earned, with no bought pack beside it.
export const isFreeLaunch = ({
  left,
  isReward,
}: Pick<PackLaunches, "left" | "isReward">): boolean => isReward && left === 1

export const describePackUse = (pack: PackLaunches): string =>
  isFreeLaunch(pack)
    ? `Use your free ${PLANS[pack.tier].name}`
    : `Use 1 of ${pack.left} pack launches`
