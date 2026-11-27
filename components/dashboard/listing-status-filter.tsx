import { Button } from "@/components/ui/button"
import {
  DASHBOARD_STATUS_FILTER,
  SUBMISSION_STATUS_LABEL,
  type DashboardStatusFilter,
} from "@/constants/moderation"
import { dashboardStatusFilterBar, dashboardStatusFilterButton } from "@/utils/dashboard/styles"

const OPTIONS = Object.values(DASHBOARD_STATUS_FILTER)

export const ListingStatusFilter = ({
  value,
  onChange,
  counts,
}: {
  value: DashboardStatusFilter
  onChange: (value: DashboardStatusFilter) => void
  counts: Record<DashboardStatusFilter, number>
}) => (
  <div className={dashboardStatusFilterBar}>
    {OPTIONS.map((option) => (
      <Button
        key={option}
        size="sm"
        variant="ghost"
        aria-pressed={value === option}
        onClick={() => onChange(option)}
        className={dashboardStatusFilterButton(option, value === option)}
      >
        {option === DASHBOARD_STATUS_FILTER.ALL ? "All" : SUBMISSION_STATUS_LABEL[option]} (
        {counts[option]})
      </Button>
    ))}
  </div>
)
