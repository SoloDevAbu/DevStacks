import type { Metadata } from "next"
import Link from "next/link"
import { requireAdmin } from "@/lib/auth/admin"
import { getAdminClaims } from "@/db/queries/admin/claims"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { AdminFilterLinks } from "@/components/admin/admin-filter-links"
import { ClaimReviewActions } from "@/components/admin/claim-review-actions"
import { CrawlablePagination } from "@/components/shared/crawlable-pagination"
import { ItemTypeBadge } from "@/components/shared/item-type-badge"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ROUTES } from "@/constants/routes"
import { ADMIN_PAGE_SIZE } from "@/constants/moderation"
import {
  CLAIM_REASON_LABEL,
  CLAIM_STATUS,
  CLAIM_STATUSES,
  CLAIM_STATUS_LABEL,
  type ClaimStatus,
} from "@/constants/claims"
import {
  readEnumParam,
  readPage,
  totalPages,
  type AdminSearchParams,
} from "@/utils/admin/search-params"
import { formatAdminDateTime } from "@/utils/admin/format"
import {
  adminCellMeta,
  adminCellTitle,
  adminEmptyState,
  adminFilterBar,
  adminPagination,
} from "@/utils/admin/styles"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Claims" }

const STATUS_OPTIONS = CLAIM_STATUSES.map((value) => ({
  value,
  label: CLAIM_STATUS_LABEL[value],
}))

export default async function AdminClaimsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>
}) {
  await requireAdmin()
  const params = await searchParams
  const status = readEnumParam<ClaimStatus>(
    params,
    "status",
    CLAIM_STATUSES,
    CLAIM_STATUS.PENDING
  )
  const page = readPage(params)
  const { rows, total } = await getAdminClaims({ status, page })
  const isPending = status === CLAIM_STATUS.PENDING

  return (
    <>
      <AdminPageHeader
        title="Listing claims & flags"
        description={`${total} ${total === 1 ? "claim" : "claims"} in this view. Review ownership claims and duplicate URL reports.`}
      />

      <div className={adminFilterBar}>
        <AdminFilterLinks
          label="Status"
          basePath={ROUTES.ADMIN_CLAIMS}
          paramKey="status"
          options={STATUS_OPTIONS}
          current={status}
          params={{ status }}
        />
      </div>

      {rows.length === 0 ? (
        <p className={adminEmptyState}>No claims in this view.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Listing</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Current owner</TableHead>
              <TableHead>Claimant &amp; reason</TableHead>
              <TableHead>Proof / Details</TableHead>
              <TableHead>{isPending ? "Reported" : "Resolved"}</TableHead>
              <TableHead>{isPending ? "Actions" : "Resolution"}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="max-w-xs">
                  <div className="flex flex-col gap-0.5">
                    <Link
                      href={ROUTES.ADMIN_SUBMISSION(row.itemType, row.itemId)}
                      prefetch={false}
                      className={adminCellTitle}
                    >
                      {row.listingName}
                    </Link>
                    <span className={adminCellMeta}>{row.websiteUrl}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <ItemTypeBadge kind={row.itemType} />
                </TableCell>
                <TableCell className={adminCellMeta}>
                  <div className="flex flex-col gap-0.5">
                    <span>{row.ownerName ?? "—"}</span>
                    <span>{row.ownerEmail ?? "—"}</span>
                  </div>
                </TableCell>
                <TableCell className="max-w-xs">
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-medium text-slate-500 uppercase">
                        Contact (unverified)
                      </span>
                      <span className="text-xs font-medium text-slate-900">
                        {row.reporterEmail}
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] font-medium text-slate-500 uppercase">
                        Google Account
                      </span>
                      <span className="text-xs text-slate-700">
                        {row.reporterAccountEmail
                          ? `${row.reporterAccountEmail}${row.reporterAccountVerified ? " (verified)" : " (unverified)"}`
                          : "Anonymous (not signed in)"}
                      </span>
                    </div>
                    {row.reporterAccountEmail &&
                      row.reporterAccountEmail.toLowerCase() !==
                        row.reporterEmail.toLowerCase() && (
                        <Badge
                          variant="destructive"
                          className="w-fit text-[10px]"
                        >
                          Account email differs
                        </Badge>
                      )}
                    <Badge variant="outline" className="w-fit text-[10px]">
                      {CLAIM_REASON_LABEL[row.reason]}
                    </Badge>
                  </div>
                </TableCell>
                <TableCell className="max-w-sm">
                  <p className="text-xs whitespace-pre-wrap text-slate-700">
                    {row.proofDetails}
                  </p>
                </TableCell>
                <TableCell className={adminCellMeta}>
                  {formatAdminDateTime(isPending ? row.createdAt : row.resolvedAt)}
                  {!isPending && row.resolverEmail && ` · ${row.resolverEmail}`}
                </TableCell>
                <TableCell>
                  {isPending ? (
                    <ClaimReviewActions
                      id={row.id}
                      reporterEmail={row.reporterEmail}
                      reporterAccountEmail={row.reporterAccountEmail}
                    />
                  ) : (
                    <div className="flex flex-col gap-1">
                      <Badge variant="outline" className="w-fit text-[10px]">
                        {CLAIM_STATUS_LABEL[row.status]}
                      </Badge>
                      {row.adminNote && (
                        <span className={adminCellMeta}>{row.adminNote}</span>
                      )}
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <div className={adminPagination}>
        <CrawlablePagination
          currentPage={page}
          totalPages={totalPages(total, ADMIN_PAGE_SIZE)}
          basePath={ROUTES.ADMIN_CLAIMS}
          params={{ status }}
        />
      </div>
    </>
  )
}
