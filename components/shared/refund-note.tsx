import Link from "next/link"
import {
  LISTING_REFUND_NOTE,
  LIVE_LISTING_NOTE,
} from "@/constants/listing-refund"
import { ROUTES } from "@/constants/routes"
import { inlineTextLink, launchChoiceNote } from "@/utils/styles"

// Opens the policy in a new tab, so a buyer doesn't lose the open dialog.
export const RefundNote = ({ isLive = false }: { isLive?: boolean }) => (
  <p className={launchChoiceNote}>
    {isLive && `${LIVE_LISTING_NOTE} `}
    {LISTING_REFUND_NOTE}{" "}
    <Link href={ROUTES.REFUND} target="_blank" className={inlineTextLink}>
      Refund policy
    </Link>
  </p>
)
