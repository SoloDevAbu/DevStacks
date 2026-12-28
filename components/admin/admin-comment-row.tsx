import Link from "next/link"
import { RemoveCommentButton } from "@/components/admin/remove-comment-button"
import type { ItemKind } from "@/constants/items"
import { formatAdminDateTime } from "@/utils/admin/format"
import {
  adminCellMeta,
  adminCommentBody,
  adminStoryRow,
} from "@/utils/admin/styles"
import { inlineTextLink } from "@/utils/styles"
import { getListingPath } from "@/utils/urls"

interface AdminCommentRowProps {
  comment: {
    id: string
    itemType: ItemKind
    itemName: string
    itemSlug: string
    body: string
    createdAt: Date
  }
  // Left out where the page already names the author.
  author?: string
}

export const AdminCommentRow = ({ comment, author }: AdminCommentRowProps) => (
  <li className={adminStoryRow}>
    <div className="flex min-w-0 flex-col gap-1">
      <p className={adminCellMeta}>
        {author && `${author} on `}
        <Link
          href={getListingPath({
            itemKind: comment.itemType,
            slug: comment.itemSlug,
          })}
          prefetch={false}
          className={inlineTextLink}
        >
          {comment.itemName}
        </Link>
        {" · "}
        {formatAdminDateTime(comment.createdAt)}
      </p>
      <p className={adminCommentBody}>{comment.body}</p>
    </div>
    <RemoveCommentButton itemType={comment.itemType} id={comment.id} />
  </li>
)
