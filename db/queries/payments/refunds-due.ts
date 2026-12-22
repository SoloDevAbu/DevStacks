import { db } from "@/db"
import { payments, type Payment } from "@/db/schema"
import type { DbClient } from "@/db/queries/listings/check-url"
import { failPendingPayment } from "@/db/queries/payments"
import { REFUND_DUE_KIND } from "@/constants/payments"
import { withPlanGrant, type PlanGrant } from "@/utils/payments/plan-grant"
import {
  withRefundClosed,
  withRefundDue,
  type RefundDue,
} from "@/utils/payments/refunds-due"
import { eq, sql } from "drizzle-orm"

type NotedPayment = Pick<Payment, "id" | "metadata">

const UNKNOWN_CHARGE = "unknown"

// The metadata is JSON in a text column, where a quoted key can't be part of a value: quotes inside
// a value are escaped. Casting it to jsonb would fail the whole query on one malformed row.
export const hasRefundDue = () =>
  sql`strpos(coalesce(${payments.metadata}, ''), '"refundsDue":') > 0`

// updatedAt stays as it is: for a paid row it marks the start of the listing's paid placement, which
// a note about a refund must not start again.
const setMetadata = (client: DbClient, id: string, metadata: string) =>
  client
    .update(payments)
    .set({ metadata })
    .where(eq(payments.id, id))

export const lockPayment = async (
  client: DbClient,
  paymentId: string
): Promise<Payment> => {
  const [payment] = await client
    .select()
    .from(payments)
    .where(eq(payments.id, paymentId))
    .for("update")
  if (!payment) throw new Error(`Payment ${paymentId} not found`)
  return payment
}

// Reads the metadata again because a refund note may have changed it in the same transaction.
export const recordPlanGrant = async (
  client: DbClient,
  paymentId: string,
  grant: PlanGrant
): Promise<void> => {
  const { metadata } = await lockPayment(client, paymentId)
  await setMetadata(client, paymentId, withPlanGrant(metadata, grant))
}

// Keeps the reason and the charge on the payment until the refund arrives, because logs are sampled.
// The caller holds the payment's row lock. Returns null when the charge was already refunded.
export const recordRefundDue = async (
  client: DbClient,
  payment: NotedPayment,
  {
    chargeId = UNKNOWN_CHARGE,
    kind = REFUND_DUE_KIND.REFUND,
    reason,
  }: { chargeId?: string; kind?: RefundDue["kind"]; reason: string }
): Promise<RefundDue | null> => {
  const due = { chargeId, kind, reason }
  const metadata = withRefundDue(payment.metadata, due)
  if (!metadata) return null
  await setMetadata(client, payment.id, metadata)
  return due
}

export const closeRefundDue = async (
  client: DbClient,
  payment: NotedPayment,
  chargeId?: string
): Promise<void> => {
  const metadata = chargeId && withRefundClosed(payment.metadata, chargeId)
  if (metadata) await setMetadata(client, payment.id, metadata)
}

const isSettled = ({ status }: Payment): boolean =>
  status === "succeeded" || status === "refunded"

// The same charge arriving again is a harmless redelivery; another charge is the buyer's money.
const isRepeatedDelivery = (payment: Payment, chargeId?: string): boolean =>
  isSettled(payment) &&
  (!chargeId || !payment.dodoPaymentId || chargeId === payment.dodoPaymentId)

// For a charge on a payment that can no longer be settled. Returns null when nothing is owed.
export const recordUnexpectedCharge = async (
  client: DbClient,
  payment: Payment,
  chargeId?: string
): Promise<RefundDue | null> => {
  if (isRepeatedDelivery(payment, chargeId)) return null
  return recordRefundDue(client, payment, {
    chargeId,
    reason: isSettled(payment)
      ? `duplicate charge, the payment was already ${payment.status} by ${payment.dodoPaymentId}`
      : `the checkout was ${payment.status} before it was paid`,
  })
}

// For a charge that does not cover the payment. Only a charge from our own checkout closes the
// payment; any other leaves it open for the checkout we opened.
export const refuseCharge = ({
  paymentId,
  chargeId,
  reason,
  isOwnSession,
}: {
  paymentId: string
  chargeId?: string
  reason: string
  isOwnSession: boolean
}): Promise<RefundDue | null> =>
  db.transaction(async (tx) => {
    const payment = await lockPayment(tx, paymentId)
    if (isRepeatedDelivery(payment, chargeId)) return null
    if (isOwnSession) {
      await failPendingPayment({ id: paymentId, dodoPaymentId: chargeId }, tx)
    }
    return recordRefundDue(tx, payment, { chargeId, reason })
  })

export const getPaymentByRefundDue = async (
  chargeId: string
): Promise<Payment | null> => {
  const [payment] = await db
    .select()
    .from(payments)
    .where(
      sql`${hasRefundDue()} AND strpos(${payments.metadata}, ${`"chargeId":${JSON.stringify(chargeId)}`}) > 0`
    )
    .limit(1)
  return payment ?? null
}

export const closeRefund = (
  paymentId: string,
  chargeId: string
): Promise<void> =>
  db.transaction(async (tx) =>
    closeRefundDue(tx, await lockPayment(tx, paymentId), chargeId)
  )
