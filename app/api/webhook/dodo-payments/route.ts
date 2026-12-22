import { after } from "next/server"
import { Webhooks } from "@dodopayments/nextjs"
import { db } from "@/db"
import { tools, products, launches, type Payment } from "@/db/schema"
import { generateAndSaveLaunchBlog } from "@/lib/ai/launch-blog-service"
import { eq } from "drizzle-orm"
import {
  failPendingPayment,
  getPaymentById,
  getPaymentByDodoPaymentId,
  updatePaymentStatus,
} from "@/db/queries/payments"
import {
  refundPayment,
  settleListingPayment,
} from "@/db/queries/payments/settle-listing"
import {
  getAdById,
  updateAdStatus,
  activateAdWeeks,
  deactivateAdWeeks,
} from "@/db/queries/ads"
import type { Tier } from "@/constants/plans"
import { revalidateCatalog, revalidateUpcoming } from "@/lib/cache/revalidate"
import { getUserContact } from "@/db/queries/users/get-profile"
import { sendSubmissionReceivedEmail } from "@/lib/email/submission"
import { SUBMISSION_STATUS } from "@/constants/moderation"
import type { LaunchItemType } from "@/constants/launches"

const listingEmailColumns = (table: typeof tools | typeof products) => ({
  id: table.id,
  slug: table.slug,
  status: table.status,
  name: table.name,
  tier: table.tier,
  launchYear: table.launchYear,
  launchWeek: table.launchWeek,
})

type PaidListing = {
  id: string
  slug: string
  status: string
  name: string
  tier: string
  launchYear: number | null
  launchWeek: number | null
}

interface DodoWebhookData {
  payment_id?: string
  total_amount?: number
  currency?: string
  discount_id?: string | null
  discounts?: unknown[] | null
  is_partial?: boolean
  customer?: {
    customer_id?: string
    email?: string
    name?: string
  }
  metadata?: Record<string, string | undefined>
}

interface DodoWebhookPayload {
  business_id?: string
  type?: string
  timestamp?: string
  data?: DodoWebhookData
}

const getWebhookKey = () => {
  const key = process.env.DODO_PAYMENTS_WEBHOOK_SECRET
  if (!key) {
    throw new Error("DODO_PAYMENTS_WEBHOOK_SECRET is not configured")
  }
  return key
}

const getEventData = (rawPayload: unknown) =>
  (rawPayload as DodoWebhookPayload | undefined)?.data

const findPayment = async (
  event: string,
  { payment_id: dodoPaymentId, metadata }: DodoWebhookData
): Promise<Payment | null> => {
  const paymentId = metadata?.paymentId
  const payment =
    (paymentId ? await getPaymentById(paymentId) : null) ??
    (dodoPaymentId ? await getPaymentByDodoPaymentId(dodoPaymentId) : null)

  if (!payment) {
    console.error(
      `[Dodo Webhook] ${event} for an unknown payment: Dodo payment ${dodoPaymentId ?? "none"}, payment ${paymentId ?? "none"}`
    )
  }
  return payment
}

// Everything after the payment is committed goes through here. A thrown error would make Dodo
// retry an event that is already settled, so the retry could not repair it anyway.
const runAfterCommit = async (label: string, step: () => unknown) => {
  try {
    await step()
  } catch (error) {
    console.error(`[Dodo Webhook] ${label} failed:`, error)
  }
}

// A paid launch is created as a free listing before checkout, so its "we got your submission"
// email waits for the payment to land. Upgrades of already-reviewed listings send nothing.
const confirmPaidSubmission = async (
  userId: string | null,
  itemType: LaunchItemType,
  listing: PaidListing
) => {
  if (!userId || listing.status !== SUBMISSION_STATUS.PENDING) return
  const contact = await getUserContact(userId)
  if (!contact?.email) return
  await sendSubmissionReceivedEmail({
    to: contact.email,
    listing: { ...listing, itemType },
  })
}

const refreshListingCaches = (
  itemType: LaunchItemType,
  slug: string,
  blogSlug?: string
) => {
  revalidateCatalog({
    ...(itemType === "tool" ? { toolSlug: slug } : { productSlug: slug }),
    blogSlug,
  })
  revalidateUpcoming()
}

// Dodo abandons a delivery after 30 seconds and Cloudflare allows about 30 seconds of work after
// the response, so answering first gives the single AI call its full budget. A post that is cut
// off keeps its placeholder, stays private and can be regenerated from the admin panel.
const finishPaidListing = async (
  userId: string | null,
  itemType: LaunchItemType,
  listing: PaidListing,
  blogSlug?: string
) => {
  await runAfterCommit("Cache refresh", () =>
    refreshListingCaches(itemType, listing.slug, blogSlug)
  )
  await runAfterCommit("Scheduling follow-up work", () =>
    after(() =>
      Promise.all([
        runAfterCommit("Confirmation email", () =>
          confirmPaidSubmission(userId, itemType, listing)
        ),
        // Pending listings get their launch profile when an admin approves them.
        listing.status === SUBMISSION_STATUS.APPROVED &&
          runAfterCommit("Launch profile", () =>
            generateAndSaveLaunchBlog({ itemType, itemId: listing.id })
          ),
      ])
    )
  )
}

const isUnderpaid = (
  { total_amount: paid, currency }: DodoWebhookData,
  payment: Payment
): boolean => {
  const paidCurrency = currency?.toUpperCase()
  const expectedCurrency = payment.currency.toUpperCase()
  if (paid === undefined || !paidCurrency) return false
  if (paidCurrency !== expectedCurrency) {
    console.warn(
      `Skipping amount comparison for payment ${payment.id} due to currency mismatch: expected ${expectedCurrency}, got ${paidCurrency}`
    )
    return false
  }
  return paid < payment.amount
}

// Buyers can enter a discount code on Dodo's checkout page. Codes are created only by the store
// owner, so a lower total that names one is a valid sale.
const hasDiscount = ({ discount_id, discounts }: DodoWebhookData): boolean =>
  Boolean(discount_id || discounts?.length)

const settleListing = async (payment: Payment, data: DodoWebhookData) => {
  const dodoPaymentId = data.payment_id
  const settlement = await settleListingPayment({
    paymentId: payment.id,
    dodoPaymentId,
    dodoCustomerId: data.customer?.customer_id,
  })

  switch (settlement.outcome) {
    case "already-settled": {
      const isSecondCharge =
        dodoPaymentId &&
        payment.dodoPaymentId &&
        dodoPaymentId !== payment.dodoPaymentId
      if (isSecondCharge) {
        console.error(
          `[Dodo Webhook] Duplicate charge ${dodoPaymentId} for payment ${payment.id}, already ${payment.status} by ${payment.dodoPaymentId}. Refund it in Dodo.`
        )
      } else {
        console.warn(
          `[Dodo Webhook] Skipped: payment ${payment.id} was already settled`
        )
      }
      return
    }
    case "credit":
      return
    case "listing-unavailable":
      console.error(
        `[Dodo Webhook] Payment ${payment.id} succeeded but its listing was deleted. Refund it in Dodo.`
      )
      return
    case "applied": {
      const { itemType, listing, blogSlug, isDuplicate } = settlement
      if (isDuplicate) {
        console.error(
          `[Dodo Webhook] Duplicate payment ${payment.id}: ${itemType} ${listing.id} already had the ${listing.tier} plan. Check whether to refund it.`
        )
      }
      if (listing.status === SUBMISSION_STATUS.REJECTED) {
        console.error(
          `[Dodo Webhook] Payment ${payment.id} succeeded for rejected ${itemType} ${listing.id}. Check whether to refund it.`
        )
      }
      await finishPaidListing(payment.userId, itemType, listing, blogSlug)
    }
  }
}

const applyAdTierBonus = async (
  payment: Payment,
  itemType: LaunchItemType,
  itemId: string,
  tier: Tier
) => {
  const table = itemType === "tool" ? tools : products
  const [listing] = await db
    .update(table)
    .set({ tier, updatedAt: new Date() })
    .where(eq(table.id, itemId))
    .returning(listingEmailColumns(table))

  await db
    .update(launches)
    .set({ tier, updatedAt: new Date() })
    .where(
      itemType === "tool"
        ? eq(launches.toolId, itemId)
        : eq(launches.productId, itemId)
    )

  if (listing) await finishPaidListing(payment.userId, itemType, listing)
}

const settleAd = async (payment: Payment, data: DodoWebhookData) => {
  if (payment.status !== "pending") {
    console.warn(
      `Webhook skipped: payment ${payment.id} already has status "${payment.status}"`
    )
    return
  }

  await updatePaymentStatus({
    id: payment.id,
    status: "succeeded",
    dodoPaymentId: data.payment_id,
    dodoCustomerId: data.customer?.customer_id,
  })

  const adId = payment.adId || data.metadata?.adId
  const ad = adId ? await getAdById(adId) : null
  if (ad) {
    await activateAdWeeks(ad.id)
    await updateAdStatus(ad.id, "active")
  }

  const tier = (payment.tier ?? ad?.tierBonusApplied) as Tier | null | undefined
  const toolId = payment.toolId ?? ad?.toolId
  const productId = payment.productId ?? ad?.productId
  if (tier && toolId) await applyAdTierBonus(payment, "tool", toolId, tier)
  if (tier && productId) {
    await applyAdTierBonus(payment, "product", productId, tier)
  }

  await runAfterCommit("Cache refresh", () => revalidateCatalog())
}

const pauseAd = async (adId: string) => {
  await deactivateAdWeeks(adId)
  await updateAdStatus(adId, "paused")
}

export const POST = Webhooks({
  webhookKey: getWebhookKey(),

  onPaymentSucceeded: async (rawPayload: unknown) => {
    const data = getEventData(rawPayload)
    if (!data) return

    const payment = await findPayment("payment.succeeded", data)
    if (!payment) return

    if (isUnderpaid(data, payment)) {
      const amounts = `expected ${payment.amount}, got ${data.total_amount} ${payment.currency}`
      if (!hasDiscount(data)) {
        console.error(
          `[Dodo Webhook] Amount mismatch for payment ${payment.id}: ${amounts}. Nothing was applied; refund it in Dodo.`
        )
        await failPendingPayment({
          id: payment.id,
          dodoPaymentId: data.payment_id,
        })
        return
      }
      console.warn(
        `[Dodo Webhook] Payment ${payment.id} used a discount: ${amounts}`
      )
    }

    if (payment.paymentType === "listing") await settleListing(payment, data)
    else await settleAd(payment, data)
  },

  onPaymentFailed: async (rawPayload: unknown) => {
    const data = getEventData(rawPayload)
    if (!data) return

    const payment = await findPayment("payment.failed", data)
    if (!payment) return

    const failed = await failPendingPayment({
      id: payment.id,
      dodoPaymentId: data.payment_id,
    })
    if (failed?.adId) await pauseAd(failed.adId)
  },

  onRefundSucceeded: async (rawPayload: unknown) => {
    const data = getEventData(rawPayload)
    if (!data) return

    const payment = await findPayment("refund.succeeded", data)
    if (!payment) return

    // A partial refund is a goodwill gesture or a price correction; the sale itself stands.
    if (data.is_partial && payment.paymentType === "listing") {
      console.warn(
        `[Dodo Webhook] Partial refund for payment ${payment.id}: the plan was kept`
      )
      return
    }

    const refund = await refundPayment({
      paymentId: payment.id,
      dodoPaymentId: data.payment_id,
    })
    if (payment.adId) await pauseAd(payment.adId)
    if (refund) {
      await runAfterCommit("Cache refresh", () =>
        refreshListingCaches(refund.itemType, refund.listing.slug)
      )
    }
  },
})
