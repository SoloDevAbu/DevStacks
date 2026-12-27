import { db } from "@/db"
import { payments, products, tools, users } from "@/db/schema"
import { recordAdminAction } from "@/db/queries/admin/audit"
import {
  closeRefundDue,
  hasRefundDue,
  lockPayment,
} from "@/db/queries/payments/refunds-due"
import { parsePackPurchase } from "@/utils/payments/pack"
import { parseRefundsDue } from "@/utils/payments/refunds-due"
import { and, count, desc, eq, gte, sum, type SQL } from "drizzle-orm"
import {
  ADMIN_AUDIT_ACTION,
  ADMIN_AUDIT_TARGET,
  REFUND_DUE_LABEL,
} from "@/constants/admin"
import { ADMIN_PAGE_SIZE } from "@/constants/moderation"

type PaymentStatus = (typeof payments.$inferSelect)["status"]
type PaymentType = (typeof payments.$inferSelect)["paymentType"]

export const getAdminPayments = async ({
  status,
  paymentType,
  isRefundDue = false,
  page = 1,
  pageSize = ADMIN_PAGE_SIZE,
}: {
  status?: PaymentStatus
  paymentType?: PaymentType
  isRefundDue?: boolean
  page?: number
  pageSize?: number
} = {}) => {
  const conditions: SQL[] = []
  if (status) conditions.push(eq(payments.status, status))
  if (paymentType) conditions.push(eq(payments.paymentType, paymentType))
  if (isRefundDue) conditions.push(hasRefundDue())
  const where = conditions.length ? and(...conditions) : undefined

  const [rows, [total], [due]] = await Promise.all([
    db
      .select({
        id: payments.id,
        paymentType: payments.paymentType,
        tier: payments.tier,
        amount: payments.amount,
        currency: payments.currency,
        status: payments.status,
        dodoPaymentId: payments.dodoPaymentId,
        adId: payments.adId,
        metadata: payments.metadata,
        createdAt: payments.createdAt,
        userEmail: users.email,
        toolName: tools.name,
        productName: products.name,
      })
      .from(payments)
      .innerJoin(users, eq(payments.userId, users.id))
      .leftJoin(tools, eq(payments.toolId, tools.id))
      .leftJoin(products, eq(payments.productId, products.id))
      .where(where)
      .orderBy(desc(payments.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ value: count() }).from(payments).where(where),
    db.select({ value: count() }).from(payments).where(hasRefundDue()),
  ])

  return {
    rows: rows.map(({ toolName, productName, metadata, ...row }) => ({
      ...row,
      refundsDue: parseRefundsDue(metadata),
      isPack: parsePackPurchase(metadata) !== null,
      listingName: toolName ?? productName ?? null,
    })),
    total: total?.value ?? 0,
    refundDueTotal: due?.value ?? 0,
  }
}

export type AdminPaymentRow = Awaited<
  ReturnType<typeof getAdminPayments>
>["rows"][number]

// Takes the mark off and logs who did it. No money moves and Dodo is not called. Returns false when
// the mark is already gone, so a repeated click changes and logs nothing.
export const closeRefundMark = ({
  paymentId,
  chargeId,
  adminId,
}: {
  paymentId: string
  chargeId: string
  adminId: string
}): Promise<boolean> =>
  db.transaction(async (tx) => {
    const payment = await lockPayment(tx, paymentId)
    const due = parseRefundsDue(payment.metadata).find(
      (refund) => refund.chargeId === chargeId
    )
    if (!due) return false

    await closeRefundDue(tx, payment, chargeId)
    await recordAdminAction(
      {
        adminId,
        action: ADMIN_AUDIT_ACTION.REFUND_MARK_CLOSED,
        targetType: ADMIN_AUDIT_TARGET.PAYMENT,
        targetId: paymentId,
        metadata: {
          name: `Charge ${chargeId}`,
          from: REFUND_DUE_LABEL[due.kind],
          to: "Closed",
          reviewNote: due.reason,
        },
      },
      tx
    )
    return true
  })

export const sumSucceededPaymentsSince = async (since: Date) => {
  const [row] = await db
    .select({ value: sum(payments.amount) })
    .from(payments)
    .where(and(eq(payments.status, "succeeded"), gte(payments.createdAt, since)))
  return Number(row?.value ?? 0)
}
