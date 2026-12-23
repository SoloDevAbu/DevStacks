import { db } from "@/db"
import {
  ads,
  adWeeks,
  payments,
  type Ad,
  type AdWeek,
  type Payment,
} from "@/db/schema"
import type { DbClient } from "@/db/queries/listings/check-url"
import { lockAndCountAdSlots } from "@/db/queries/ads/slots"
import {
  closeRefundDue,
  lockPayment,
  recordPlanGrant,
  recordRefundDue,
  recordUnexpectedCharge,
} from "@/db/queries/payments/refunds-due"
import {
  applyListingBonusTier,
  getListingRef,
  getUnpaidTier,
  isOpenPayment,
  lockListing,
  type ListingUpgrade,
} from "@/db/queries/payments/settle-listing"
import { AD_SLOTS_PER_WEEK, AD_STATUS } from "@/constants/ads"
import { NO_PLAN_GRANTED } from "@/utils/payments/plan-grant"
import type { RefundDue } from "@/utils/payments/refunds-due"
import { asc, eq } from "drizzle-orm"

export interface AdSettlement {
  outcome: "not-open" | "unavailable" | "applied"
  upgrade: ListingUpgrade | null
  refundDue: RefundDue | null
}

interface LockedAdPayment {
  payment: Payment
  ad: Ad | null
  weeks: AdWeek[]
}

// Checkout cancels an older ad in this same order (ad, weeks, payment) before it locks week slots.
const lockAdPayment = async (
  client: DbClient,
  paymentId: string
): Promise<LockedAdPayment> => {
  const [ref] = await client
    .select({ adId: payments.adId })
    .from(payments)
    .where(eq(payments.id, paymentId))

  const [ad] = ref?.adId
    ? await client.select().from(ads).where(eq(ads.id, ref.adId)).for("update")
    : []
  const weeks = ad
    ? await client
        .select()
        .from(adWeeks)
        .where(eq(adWeeks.adId, ad.id))
        .orderBy(asc(adWeeks.isoYear), asc(adWeeks.isoWeek))
    : []
  const payment = await lockPayment(client, paymentId)

  return { payment, ad: ad ?? null, weeks }
}

const setAdState = async (
  client: DbClient,
  adId: string,
  isActive: boolean
): Promise<void> => {
  await client
    .update(ads)
    .set({
      status: isActive ? AD_STATUS.ACTIVE : AD_STATUS.PAUSED,
      updatedAt: new Date(),
    })
    .where(eq(ads.id, adId))
  await client
    .update(adWeeks)
    .set({ status: isActive ? AD_STATUS.ACTIVE : AD_STATUS.EXPIRED })
    .where(eq(adWeeks.adId, adId))
}

// The listing is locked after the week slots, as in checkout, so the two can't wait for each other.
const findListingProblem = async (
  client: DbClient,
  ad: Ad
): Promise<string | null> => {
  const ref = getListingRef(ad)
  const listing = ref && (await lockListing(client, ref))
  if (!listing || listing.isDeleted) return "the advertised listing was deleted"
  return listing.submitterId === ad.userId
    ? null
    : "the advertised listing no longer belongs to the buyer"
}

// The slots were only held for a few minutes and a declined card releases them, so a payment can
// arrive after a week was sold to someone else or has passed.
const findWeekProblem = async (
  client: DbClient,
  weeks: AdWeek[],
  now: Date
): Promise<string | null> => {
  const ended = weeks.find(({ endDate }) => endDate < now)
  if (ended) return `week ${ended.isoWeek} of ${ended.isoYear} has ended`

  for (const { adId, placement, isoYear, isoWeek } of weeks) {
    const usedByOthers = await lockAndCountAdSlots(client, {
      placement,
      isoYear,
      isoWeek,
      ignoreAdId: adId,
    })
    if (usedByOthers >= AD_SLOTS_PER_WEEK) {
      return `week ${isoWeek} of ${isoYear} has no free slot left`
    }
  }
  return null
}

const findAdProblem = async (
  client: DbClient,
  { ad, weeks }: Pick<LockedAdPayment, "ad" | "weeks">,
  now: Date
): Promise<string | null> => {
  if (!ad || weeks.length === 0) return "the ad no longer exists"
  if (ad.status === AD_STATUS.REJECTED) return "the ad was rejected"
  return (
    (await findWeekProblem(client, weeks, now)) ??
    (await findListingProblem(client, ad))
  )
}

// Claiming the payment, activating the ad and raising the listing's plan share one transaction, so
// an error rolls all of it back and the provider's next delivery can repair it. A charge whose
// weeks are gone is still recorded as paid, which lets its refund find the payment.
export const settleAdPayment = ({
  paymentId,
  dodoPaymentId,
  dodoCustomerId,
  now = new Date(),
}: {
  paymentId: string
  dodoPaymentId?: string
  dodoCustomerId?: string
  now?: Date
}): Promise<AdSettlement> =>
  db.transaction(async (tx) => {
    const { payment, ad, weeks } = await lockAdPayment(tx, paymentId)
    if (!isOpenPayment(payment)) {
      return {
        outcome: "not-open",
        upgrade: null,
        refundDue: await recordUnexpectedCharge(tx, payment, dodoPaymentId),
      }
    }

    await tx
      .update(payments)
      .set({
        status: "succeeded",
        updatedAt: new Date(),
        ...(dodoPaymentId && { dodoPaymentId }),
        ...(dodoCustomerId && { dodoCustomerId }),
      })
      .where(eq(payments.id, paymentId))

    const reason = await findAdProblem(tx, { ad, weeks }, now)
    if (!ad || reason) {
      // A rejection was the admin's decision, so the ad keeps that status.
      if (ad && ad.status !== AD_STATUS.REJECTED) {
        await setAdState(tx, ad.id, false)
      }
      const refundDue = await recordRefundDue(tx, payment, {
        chargeId: dodoPaymentId,
        reason: `the ad was not activated because ${reason}`,
      })
      await recordPlanGrant(tx, payment.id, NO_PLAN_GRANTED)
      return { outcome: "unavailable", upgrade: null, refundDue }
    }

    await setAdState(tx, ad.id, true)
    await closeRefundDue(tx, payment, dodoPaymentId)
    const tier = payment.tier ?? ad.tierBonusApplied
    const ref = getListingRef(payment) ?? getListingRef(ad)
    if (!tier || !ref) {
      return { outcome: "applied", upgrade: null, refundDue: null }
    }

    const unpaidTier = await getUnpaidTier(tx, payment.id, ref)
    const upgrade = await applyListingBonusTier(tx, { ...ref, tier })
    // A booking discounted for a plan the listing already had has not paid for that plan.
    const granted = upgrade !== null || ad.discountAmount === 0
    await recordPlanGrant(tx, payment.id, { granted, unpaidTier })
    return { outcome: "applied", upgrade, refundDue: null }
  })

// The payment is checked under its lock, so a late failure can't pause an ad that was paid for. A
// repeated failure pauses the ad again, in case the first delivery was cut off.
export const failAdPayment = ({
  paymentId,
  dodoPaymentId,
}: {
  paymentId: string
  dodoPaymentId?: string
}): Promise<void> =>
  db.transaction(async (tx) => {
    const { payment, ad } = await lockAdPayment(tx, paymentId)
    if (!isOpenPayment(payment)) return

    if (payment.status === "pending") {
      await tx
        .update(payments)
        .set({
          status: "failed",
          updatedAt: new Date(),
          ...(dodoPaymentId && { dodoPaymentId }),
        })
        .where(eq(payments.id, paymentId))
    }
    if (ad) await setAdState(tx, ad.id, false)
  })
