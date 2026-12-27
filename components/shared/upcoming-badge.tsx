import { Badge } from "@/components/ui/badge"
import { UPCOMING_LABEL } from "@/constants/search"
import { upcomingBadge } from "@/utils/styles"

export const UpcomingBadge = () => (
  <Badge variant="outline" className={upcomingBadge}>
    {UPCOMING_LABEL}
  </Badge>
)
