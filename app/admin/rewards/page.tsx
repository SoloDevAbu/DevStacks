import type { Metadata } from "next"
import { requireAdmin } from "@/lib/auth/admin"
import { getAdminComments } from "@/db/queries/admin/comments"
import { getPendingFreeLaunches } from "@/db/queries/admin/rewards"
import { AdminCommentRow } from "@/components/admin/admin-comment-row"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { RewardDecisionActions } from "@/components/admin/reward-decision-actions"
import { CrawlablePagination } from "@/components/shared/crawlable-pagination"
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
  adminSectionHeader,
  adminStoryList,
} from "@/utils/admin/styles"
import { monoLabel } from "@/utils/styles"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Rewards" }

export default async function AdminRewardsPage({
  searchParams,
}: {
  searchParams: Promise<AdminSearchParams>
}) {
  await requireAdmin()
  const page = readPage(await searchParams)
  const [pending, { rows, total }] = await Promise.all([
    getPendingFreeLaunches(),
    getAdminComments({ page }),
  ])

  return (
    <>
      <AdminPageHeader
        title="Rewards"
        description="Read the comments behind each free Premium launch, then approve or decline it. Discounts are given automatically."
      />

      {pending.length === 0 && (
        <p className={adminEmptyState}>No free launches are waiting for you.</p>
      )}
      {pending.map((reward) => (
        <section key={reward.id} className={adminSection}>
          <div className={adminSectionHeader}>
            <div className="flex min-w-0 flex-col gap-0.5">
              <h2 className={adminCellTitle}>{reward.userName}</h2>
              <span className={adminCellMeta}>
                {reward.userEmail} · earned {formatAdminDateTime(reward.createdAt)} ·{" "}
                {reward.comments.length} comments
              </span>
            </div>
            <RewardDecisionActions id={reward.id} />
          </div>
          <ul className={adminStoryList}>
            {reward.comments.map((comment) => (
              <AdminCommentRow key={comment.id} comment={comment} />
            ))}
          </ul>
        </section>
      ))}

      <section className={adminSection}>
        <div className={adminSectionHeader}>
          <h2 className={monoLabel}>All comments</h2>
        </div>
        {rows.length === 0 ? (
          <p className={adminEmptyState}>No comments yet.</p>
        ) : (
          <ul className={adminStoryList}>
            {rows.map((comment) => (
              <AdminCommentRow
                key={comment.id}
                comment={comment}
                author={`${comment.userName} (${comment.userEmail})`}
              />
            ))}
          </ul>
        )}
      </section>

      <div className={adminPagination}>
        <CrawlablePagination
          currentPage={page}
          totalPages={totalPages(total, ADMIN_PAGE_SIZE)}
          basePath={ROUTES.ADMIN_REWARDS}
        />
      </div>
    </>
  )
}
