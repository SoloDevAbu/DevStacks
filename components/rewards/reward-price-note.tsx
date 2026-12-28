import { REWARD_PLAN } from "@/constants/rewards"
import { launchChoiceNote } from "@/utils/styles"

export const RewardPriceNote = ({
  percentOff,
  price,
}: {
  percentOff: number | null
  price: string
}) =>
  percentOff && (
    <p role="status" className={launchChoiceNote}>
      Your weekly reward takes {percentOff}% off, so you pay {price} instead of{" "}
      {REWARD_PLAN.price}. It is used once you pay.
    </p>
  )
