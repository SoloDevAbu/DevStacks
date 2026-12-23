"use client"

import { useState } from "react"
import { ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EmbedBadgeDialog } from "@/components/shared/embed-badge-dialog"
import type { ListingKind } from "@/db/queries/badges/badge-listings"
import { getBadgeNotice } from "@/utils/badges/badge-copy"
import { badgeNotice } from "@/utils/styles"

interface BadgeStatusNoticeProps {
  name: string
  slug: string
  type: ListingKind
  websiteUrl?: string | null
  tier?: string | null
  status?: string | null
  badgeVerified?: boolean
  badgeCheckFailures?: number
}

export const BadgeStatusNotice = (props: BadgeStatusNoticeProps) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const notice = getBadgeNotice(props)

  // Verifying can remove the notice (paid makers), so the open dialog must not depend on it.
  return (
    <>
      {notice && (
        <div className={badgeNotice(notice.tone)}>
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" />
            <p className="text-xs leading-relaxed">
              <span className="font-bold">{notice.title}.</span> {notice.body}
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setIsDialogOpen(true)}
            className="shrink-0 bg-white text-xs font-semibold text-slate-800"
          >
            {notice.action}
          </Button>
        </div>
      )}

      {isDialogOpen && (
        <EmbedBadgeDialog
          isOpen={isDialogOpen}
          onClose={() => setIsDialogOpen(false)}
          name={props.name}
          slug={props.slug}
          type={props.type}
          websiteUrl={props.websiteUrl}
        />
      )}
    </>
  )
}
