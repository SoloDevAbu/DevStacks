"use client"

import Link from "next/link"
import { DashedTable } from "@/components/shared/dashed-table"
import { ItemTypeBadge } from "@/components/shared/item-type-badge"
import { ProductLogo } from "@/components/shared/product-logo"
import { cn } from "@/lib/utils"
import type { ItemKind } from "@/constants/items"
import { ROUTES } from "@/constants/routes"
import {
  emptyStateBox,
  inlineTextLink,
  monoLabel,
  mutedText,
  textRowLink,
  upcomingListingLink,
  upcomingWeekSectionHeader,
  upcomingWeekSectionTitle,
} from "@/utils/styles"

const COLUMNS = ["Listing", "Type", "Category", "Plan", "Maker"] as const

export interface UpcomingWeekRow {
  href: string
  name: string
  tagline: string
  logoUrl: string | null
  websiteUrl: string
  itemKind: ItemKind
  category: string | null
  planName: string
  maker: string | null
  makerHref: string | null
}

export interface UpcomingWeekSection {
  // Year and week, as in "2027-W2". Used in the page's anchor links.
  id: string
  title: string
  slotSummary: string
  rows: UpcomingWeekRow[]
}

interface UpcomingWeekListProps {
  weeks: UpcomingWeekSection[]
}

// A client component, so the page data holds each row's text once instead of its full markup.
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
    <div className="flex flex-col">
      {weeks.map((week) => (
        <section
          key={week.id}
          aria-labelledby={`heading-${week.id}`}
          className="bg-white"
        >
          <div id={`week-${week.id}`} className={upcomingWeekSectionHeader}>
            <div>
              <h2
                id={`heading-${week.id}`}
                className={upcomingWeekSectionTitle}
              >
                {week.title}
              </h2>
            </div>
            <p className={monoLabel}>{week.slotSummary}</p>
          </div>

          <DashedTable
            columns={COLUMNS}
            rows={week.rows.map((row) => [
              <div key="listing" className="flex items-center gap-3">
                <ProductLogo
                  text={row.name.slice(0, 2).toUpperCase()}
                  imageUrl={row.logoUrl}
                  websiteUrl={row.websiteUrl}
                  alt={row.name}
                  className="size-8 shrink-0 rounded-md border border-slate-200 text-xs"
                />
                <div className="min-w-0">
                  <Link href={row.href} className={upcomingListingLink}>
                    {row.name}
                  </Link>
                  <p className={cn(mutedText, "font-normal")}>{row.tagline}</p>
                </div>
              </div>,
              <ItemTypeBadge key="type" kind={row.itemKind} />,
              row.category ?? "—",
              row.planName,
              row.makerHref ? (
                <Link key="maker" href={row.makerHref} className={textRowLink}>
                  {row.maker}
                </Link>
              ) : (
                (row.maker ?? "—")
              ),
            ])}
          />
        </section>
      ))}
    </div>
  )
}
