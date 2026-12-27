import { db } from "@/db"
import { payments } from "@/db/schema"
import type { Payment, NewPayment } from "@/db/schema"
import type { DbClient } from "@/db/queries/listings/check-url"
import type { LaunchItemType } from "@/constants/launches"
import type { RequestedWeek } from "@/utils/launches/paid-week"
import { parseRequestedWeek } from "@/utils/payments/requested-week"
import { eq, desc, and, inArray } from "drizzle-orm"

export type PaymentStatus =
  "pending" | "succeeded" | "failed" | "refunded" | "cancelled"

export const createPayment = async (
  data: NewPayment,
  client: any = db
): Promise<Payment> => {
  const [payment] = await client.insert(payments).values(data).returning()
  return payment
}

export const getPaymentByIdempotencyKey = async (
  idempotencyKey: string,
  userId: string
): Promise<Payment | null> => {
  const [payment] = await db
    .select()
    .from(payments)
    .where(
      and(
        eq(payments.idempotencyKey, idempotencyKey),
        eq(payments.userId, userId)
      )
    )
    .limit(1)

  return payment ?? null
}

export const updatePaymentDodoSession = async ({
  id,
  dodoCheckoutSessionId,
  checkoutUrl,
}: {
  id: string
  dodoCheckoutSessionId: string
  checkoutUrl?: string | null
}): Promise<Payment | null> => {
  const [updated] = await db
    .update(payments)
    .set({
      dodoCheckoutSessionId,
      checkoutUrl,
      updatedAt: new Date(),
    })
    .where(eq(payments.id, id))
    .returning()

  return updated ?? null
}

export const getPaymentById = async (id: string): Promise<Payment | null> => {
  const [payment] = await db
    .select()
    .from(payments)
    .where(eq(payments.id, id))
    .limit(1)

  return payment ?? null
}

export const getPaymentByDodoPaymentId = async (
  dodoPaymentId: string
): Promise<Payment | null> => {
  const [payment] = await db
    .select()
    .from(payments)
    .where(eq(payments.dodoPaymentId, dodoPaymentId))
    .limit(1)

  return payment ?? null
}

export const getPaymentByCheckoutSessionId = async (
  dodoCheckoutSessionId: string
): Promise<Payment | null> => {
  const [payment] = await db
    .select()
    .from(payments)
    .where(eq(payments.dodoCheckoutSessionId, dodoCheckoutSessionId))
    .limit(1)

  return payment ?? null
}

// The week asked for in an abandoned checkout. Only the listing's newest payment counts: once a
// later one was paid, its week is the buyer's choice and an older attempt must not bring back another.
export const getUnpaidRequestedWeek = async (
  {
    itemType,
    itemId,
  }: {
    itemType: LaunchItemType
    itemId: string
  },
  client: DbClient = db
): Promise<RequestedWeek | null> => {
  const [latest] = await client
    .select({ status: payments.status, metadata: payments.metadata })
    .from(payments)
    .where(
      and(
        eq(payments.paymentType, "listing"),
        itemType === "tool"
          ? eq(payments.toolId, itemId)
          : eq(payments.productId, itemId)
      )
    )
    .orderBy(desc(payments.createdAt))
    .limit(1)

  const isUnpaid = latest?.status === "pending" || latest?.status === "failed"
  return isUnpaid ? parseRequestedWeek(latest.metadata) : null
}

export const updatePaymentStatus = async ({
  id,
  status,
  dodoPaymentId,
  dodoCustomerId,
}: {
  id: string
  status: PaymentStatus
  dodoPaymentId?: string
  dodoCustomerId?: string
}): Promise<Payment | null> => {
  const updateData: Partial<NewPayment> = {
    status,
    updatedAt: new Date(),
  }

  if (dodoPaymentId) {
    updateData.dodoPaymentId = dodoPaymentId
  }

  if (dodoCustomerId) {
    updateData.dodoCustomerId = dodoCustomerId
  }

  const [updated] = await db
    .update(payments)
    .set(updateData)
    .where(eq(payments.id, id))
    .returning()

  return updated ?? null
}

// Events can arrive late or out of order, so a failure never overwrites a settled payment.
// Returns null when the payment was no longer pending.
export const failPendingPayment = async (
  {
    id,
    dodoPaymentId,
  }: {
    id: string
    dodoPaymentId?: string
  },
  client: DbClient = db
): Promise<Payment | null> => {
  const [updated] = await client
    .update(payments)
    .set({
      status: "failed",
      updatedAt: new Date(),
      ...(dodoPaymentId && { dodoPaymentId }),
    })
    .where(and(eq(payments.id, id), eq(payments.status, "pending")))
    .returning()

  return updated ?? null
}

export const getUserPayments = async (userId: string): Promise<Payment[]> => {
  return db
    .select()
    .from(payments)
    .where(eq(payments.userId, userId))
    .orderBy(desc(payments.createdAt))
}

export const cancelPendingPaymentsByAdIds = async (
  adIds: string[],
  client: any = db
): Promise<void> => {
  if (adIds.length === 0) return

  await client
    .update(payments)
    .set({ status: "cancelled", updatedAt: new Date() })
    .where(and(inArray(payments.adId, adIds), eq(payments.status, "pending")))
}
