import { NextResponse } from "next/server"
import { withAdmin } from "@/lib/auth/with-admin"
import { closeRefundMark } from "@/db/queries/admin/payments"
import { refundMarkCloseSchema } from "@/lib/validation/admin"

export const POST = withAdmin(async (req, { admin }) => {
  const parsed = refundMarkCloseSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payment or charge." }, { status: 400 })
  }

  const closed = await closeRefundMark({ ...parsed.data, adminId: admin.id })
  return NextResponse.json({ success: true, closed })
})
