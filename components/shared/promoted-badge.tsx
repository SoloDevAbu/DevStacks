import { Badge } from "@/components/ui/badge"
import { PROMOTED_DESCRIPTION, PROMOTED_LABEL } from "@/constants/rankings"
import { promotedBadge } from "@/utils/styles"

export const PromotedBadge = () => (
  <Badge
    variant="outline"
    className={promotedBadge}
    title={PROMOTED_DESCRIPTION}
  >
    {PROMOTED_LABEL}
  </Badge>
)
