import { NextResponse } from "next/server"
import { z } from "zod"
import { withAdmin } from "@/lib/auth/with-admin"
import { resolveListingClaimSchema } from "@/lib/validation/claim"
import {
  ClaimResolutionError,
  resolveAdminClaim,
} from "@/db/queries/admin/claims"
import { recordAdminAction } from "@/db/queries/admin/audit"
import {
  revalidateCatalog,
  revalidateMaker,
  revalidateUpcoming,
} from "@/lib/cache/revalidate"
import { ADMIN_AUDIT_ACTION, ADMIN_AUDIT_TARGET } from "@/constants/admin"
import { CLAIM_RESOLUTION_ACTION } from "@/constants/claims"

const uuidParamSchema = z.string().uuid("Invalid claim ID")

const AUDIT_ACTION_BY_CLAIM_ACTION = {
  [CLAIM_RESOLUTION_ACTION.TRANSFER_OWNERSHIP]:
    ADMIN_AUDIT_ACTION.OWNERSHIP_TRANSFERRED,
  [CLAIM_RESOLUTION_ACTION.REMOVE_LISTING]: ADMIN_AUDIT_ACTION.CLAIM_RESOLVED,
  [CLAIM_RESOLUTION_ACTION.DISMISS]: ADMIN_AUDIT_ACTION.CLAIM_DISMISSED,
} as const

export const PATCH = withAdmin<{ id: string }>(async (req, { params, admin }) => {
  const { id } = await params
  if (!uuidParamSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid claim ID." }, { status: 400 })
  }

  const parsed = resolveListingClaimSchema.safeParse(
    await req.json().catch(() => null)
  )
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid payload." },
      { status: 400 }
    )
  }

  const { action, adminNote, transferTarget } = parsed.data
  let result
  try {
    result = await resolveAdminClaim({
      id,
      action,
      adminId: admin.id,
      adminNote,
      transferTarget,
    })
  } catch (err) {
    if (err instanceof ClaimResolutionError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    throw err
  }

  await recordAdminAction({
    adminId: admin.id,
    action: AUDIT_ACTION_BY_CLAIM_ACTION[action],
    targetType: ADMIN_AUDIT_TARGET.CLAIM,
    targetId: id,
    metadata: {
      itemType: result.claim.itemType,
      itemId: result.listing.id,
      slug: result.listing.slug,
      name: result.listing.name,
      action,
      transferTarget: transferTarget ?? null,
      previousOwnerId: result.previousOwnerId,
      transferredToUserId: result.transferredToUserId,
      adminNote: adminNote ?? null,
    },
  })

  revalidateCatalog({
    [result.claim.itemType === "tool" ? "toolSlug" : "productSlug"]:
      result.listing.slug,
    makerUsername: result.previousOwnerUsername ?? undefined,
    blogSlug: result.blogSlug ?? undefined,
  })
  if (
    result.newOwnerUsername &&
    result.newOwnerUsername !== result.previousOwnerUsername
  ) {
    revalidateMaker(result.newOwnerUsername)
  }
  if (action === CLAIM_RESOLUTION_ACTION.REMOVE_LISTING) {
    revalidateUpcoming()
  }

  return NextResponse.json({
    success: true,
    data: { id: result.claim.id, status: result.claim.status },
  })
})
