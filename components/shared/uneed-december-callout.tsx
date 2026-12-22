import Link from "next/link"
import { ROUTES } from "@/constants/routes"
import type { DecemberFreeSlotCallout } from "@/lib/launches/uneed-status"
import { comparisonCalloutBanner, inlineTextLink } from "@/utils/styles"

export const UneedDecemberCallout = ({
  callout,
}: {
  callout: DecemberFreeSlotCallout
}) => (
  <div className={comparisonCalloutBanner} role="note">
    <p>
      <strong className="font-semibold text-slate-900">{callout.lead}</strong>{" "}
      {callout.availability}{" "}
      <Link href={ROUTES.UPCOMING} className={inlineTextLink}>
        Check /upcoming →
      </Link>{" "}
      or{" "}
      <Link href={ROUTES.SUBMIT} className={inlineTextLink}>
        reserve a free slot →
      </Link>
    </p>
  </div>
)
