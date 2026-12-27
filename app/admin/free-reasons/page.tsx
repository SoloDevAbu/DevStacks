import type { Metadata } from "next"
import { requireAdmin } from "@/lib/auth/admin"
import { getAdminFreeReasons } from "@/db/queries/admin/free-reasons"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { CrawlablePagination } from "@/components/shared/crawlable-pagination"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { FREE_REASONS, FREE_REASON_LABEL } from "@/constants/free-reason"
import { ADMIN_PAGE_SIZE } from "@/constants/moderation"
import { ROUTES } from "@/constants/routes"
import { formatAdminDateTime } from "@/utils/admin/format"
import {
  readPage,
  totalPages,
  type AdminSearchParams,
} from "@/utils/admin/search-params"
import {
  adminCellMeta,
  adminCellTitle,
  adminEmptyState,
  adminPagination,
  adminSection,
} from "@/utils/admin/styles"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Why free?" }

export default async function AdminFreeReasonsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>
}) {
  await requireAdmin()
  const page = readPage(await searchParams)
  const { rows, asked, answered, countByReason } = await getAdminFreeReasons({
    page,
  })

  return (
    <>
      <AdminPageHeader
        title="Why makers chose free"
        description={`Asked ${asked} ${asked === 1 ? "time" : "times"}, answered ${answered}. Each maker is asked at most once a month.`}
      />

      <section className={adminSection}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Reason</TableHead>
              <TableHead>Times picked</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {FREE_REASONS.map((reason) => (
              <TableRow key={reason}>
                <TableCell>{FREE_REASON_LABEL[reason]}</TableCell>
                <TableCell className="tabular-nums">
                  {countByReason.get(reason) ?? 0}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      {rows.length === 0 ? (
        <p className={adminEmptyState}>No answers yet.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Maker</TableHead>
              <TableHead>Reasons</TableHead>
              <TableHead>In their words</TableHead>
              <TableHead>Answered</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>
                  <div className="flex flex-col gap-0.5">
                    <span className={adminCellTitle}>{row.userName}</span>
                    <span className={adminCellMeta}>{row.userEmail}</span>
                  </div>
                </TableCell>
                <TableCell className="max-w-xs whitespace-normal">
                  {row.reasons
                    .map((reason) => FREE_REASON_LABEL[reason] ?? reason)
                    .join("; ") || "—"}
                </TableCell>
                <TableCell className="max-w-sm break-words whitespace-pre-wrap">
                  {row.details ?? "—"}
                </TableCell>
                <TableCell className={adminCellMeta}>
                  {formatAdminDateTime(row.answeredAt)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <div className={adminPagination}>
        <CrawlablePagination
          currentPage={page}
          totalPages={totalPages(answered, ADMIN_PAGE_SIZE)}
          basePath={ROUTES.ADMIN_FREE_REASONS}
        />
      </div>
    </>
  )
}
