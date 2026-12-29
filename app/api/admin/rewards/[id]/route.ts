import { NextResponse } from "next/server"
import { withAdmin } from "@/lib/auth/with-admin"
import { decideFreeLaunch } from "@/db/queries/admin/rewards"
import { adminIdSchema, rewardDecisionSchema } from "@/lib/validation/admin"

export const PATCH = withAdmin<{ id: string }>(async (req, { params, admin }) => {
  const id = adminIdSchema.safeParse((await params).id)
  const parsed = rewardDecisionSchema.safeParse(await req.json().catch(() => null))
  if (!id.success || !parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 })
  }

  const isDecided = await decideFreeLaunch({
    id: id.data,
    decision: parsed.data.decision,
    adminId: admin.id,
  })
  return isDecided
    ? NextResponse.json({ success: true })
    : NextResponse.json(
        { error: "This reward was already decided or cancelled." },
        { status: 409 }
      )
})
