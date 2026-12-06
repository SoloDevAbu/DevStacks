import Link from "next/link"
import { ItemTypeBadge } from "@/components/shared/item-type-badge"
import { ProductLogo } from "@/components/shared/product-logo"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { MAX_FREE_LAUNCHES_PER_WEEK } from "@/constants/launches"
import { PLANS } from "@/constants/plans"
import { ROUTES } from "@/constants/routes"
import type { UpcomingLaunchWeek } from "@/db/queries/launches/upcoming"
import { getFaviconUrl, getListingPath } from "@/utils/urls"
import {
  emptyStateBox,
  inlineTextLink,
  monoLabel,
  mutedText,
  upcomingListingLink,
  upcomingWeekSectionHeader,
  upcomingWeekSectionTitle,
} from "@/utils/styles"

interface UpcomingWeekListProps {
  weeks: UpcomingLaunchWeek[]
}

export const UpcomingWeekList = ({ weeks }: UpcomingWeekListProps) => {
  if (weeks.length === 0) {
    return (
      <div className={emptyStateBox}>
        <p className="text-sm font-semibold text-slate-600">
          No approved upcoming launches scheduled yet.
        </p>
        <p className="mt-1.5 text-xs text-slate-500">
          <Link href={ROUTES.SUBMIT} className={inlineTextLink}>
            Submit your product or tool →
          </Link>{" "}
          to reserve an upcoming launch week.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col divide-y divide-dashed divide-border">
      {weeks.map((week) => (
        <section
          key={`${week.isoYear}-${week.isoWeek}`}
          aria-labelledby={`heading-${week.isoYear}-W${week.isoWeek}`}
          className="bg-white"
        >
          <div
            id={`week-${week.isoYear}-W${week.isoWeek}`}
            className={upcomingWeekSectionHeader}
          >
            <div>
              <h2
                id={`heading-${week.isoYear}-W${week.isoWeek}`}
                className={upcomingWeekSectionTitle}
              >
                Week {week.isoWeek}, {week.isoYear} · {week.dateRange}
              </h2>
            </div>
            <p className={monoLabel}>
              {week.approvedCount} APPROVED · {week.freeSlotsUsed}/
              {MAX_FREE_LAUNCHES_PER_WEEK} FREE BOOKED ·{" "}
              {week.freeSlotsRemaining} FREE LEFT
            </p>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Listing</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Maker</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {week.items.map((item) => {
                const detailHref = getListingPath({
                  itemKind: item.itemKind,
                  slug: item.slug,
                })

                return (
                  <TableRow key={`${item.itemKind}-${item.id}`}>
                    <TableCell className="max-w-md whitespace-normal">
                      <div className="flex items-center gap-3">
                        <ProductLogo
                          text={item.name.slice(0, 2).toUpperCase()}
                          imageUrl={
                            item.logoUrl?.trim() || getFaviconUrl(item.websiteUrl)
                          }
                          websiteUrl={item.websiteUrl}
                          alt={item.name}
                          className="size-8 shrink-0 rounded-md border border-slate-200 text-xs"
                        />
                        <div className="min-w-0">
                          <Link href={detailHref} className={upcomingListingLink}>
                            {item.name}
                          </Link>
                          <p className="truncate text-xs text-slate-500">
                            {item.tagline}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <ItemTypeBadge kind={item.itemKind} />
                    </TableCell>
                    <TableCell className={mutedText}>
                      {item.category ?? "—"}
                    </TableCell>
                    <TableCell className={mutedText}>
                      {PLANS[item.tier]?.name ?? item.tier}
                    </TableCell>
                    <TableCell className={mutedText}>
                      {item.makerUsername ? (
                        <Link
                          href={ROUTES.MAKER(item.makerUsername)}
                          className="hover:text-slate-900 hover:underline"
                        >
                          @{item.makerUsername}
                        </Link>
                      ) : (
                        item.makerName ?? "—"
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </section>
      ))}
    </div>
  )
}
