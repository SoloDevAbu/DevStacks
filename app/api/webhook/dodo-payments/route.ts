import { revalidatePath } from "next/cache"
import { after, type NextRequest } from "next/server"
import { Webhooks } from "@dodopayments/nextjs"
import type { Payment } from "@/db/schema"
import { generateAndSaveLaunchBlog } from "@/lib/ai/launch-blog-service"
import {
  failPendingPayment,
  getPaymentById,
  getPaymentByDodoPaymentId,
  updatePaymentStatus,
} from "@/db/queries/payments"
import {
  applyListingBonusTier,
  refundPayment,
  settleListingPayment,
  type SettledListing,
} from "@/db/queries/payments/settle-listing"
import {
  getPaymentProblem,
  isFromOwnSession,
  type PaidEventData,
} from "@/lib/payments/verify-webhook-payment"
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
import { ROUTES } from "@/constants/routes"
import type { LaunchItemType } from "@/constants/launches"

interface DodoWebhookData extends PaidEventData {
  payment_id?: string
  // Sent with refunds only.
  amount?: number | null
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

// Only the refund of the charge that settled a payment may touch its plan. A payment can also be
// named by a second charge or by one that was rejected, so the charge id decides, and the metadata
// is used only for a settled payment whose charge id was never recorded.
const findRefundedPayment = async (
  data: DodoWebhookData
): Promise<Payment | null> => {
  const charged = data.payment_id
    ? await getPaymentByDodoPaymentId(data.payment_id)
    : null
  if (charged) return charged

  const payment = await findPayment("refund.succeeded", data)
  if (payment && (payment.dodoPaymentId || payment.status !== "succeeded")) {
    console.warn(
      `[Dodo Webhook] Refund of ${data.payment_id} is not the charge that settled payment ${payment.id}: nothing was changed`
    )
    return null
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
  listing: SettledListing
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
  // Paid listings are placed first on category pages, which nothing else refreshes for a day.
  revalidatePath(
    itemType === "tool"
      ? ROUTES.TOOL_CATEGORY_PATTERN
      : ROUTES.PRODUCT_CATEGORY_PATTERN,
    "page"
  )
}

// The early refresh can re-cache pages while the profile is still being written, so a finished
// profile needs its own.
const writeLaunchProfile = async (
  itemType: LaunchItemType,
  { id, slug }: SettledListing
) => {
  const result = await generateAndSaveLaunchBlog({ itemType, itemId: id })
  if (result.success) refreshListingCaches(itemType, slug, result.blog?.slug)
}

// Dodo abandons a delivery after 30 seconds and Cloudflare allows about 30 seconds of work after
// the response, so answering first gives the single AI call its full budget. A post that is cut
// off keeps its placeholder, stays private and can be regenerated from the admin panel.
const finishPaidListing = async (
  userId: string | null,
  itemType: LaunchItemType,
  listing: SettledListing,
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
            writeLaunchProfile(itemType, listing)
          ),
      ])
    )
  )
}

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

const isSettled = ({ status }: Payment) =>
  status === "succeeded" || status === "refunded"

const settleAd = async (payment: Payment, data: DodoWebhookData) => {
  if (payment.status !== "pending") {
    if (isSettled(payment)) {
      console.warn(
        `[Dodo Webhook] Skipped: ad payment ${payment.id} is already ${payment.status}`
      )
    } else {
      console.error(
        `[Dodo Webhook] Ad payment ${payment.id} succeeded as ${data.payment_id} after it was ${payment.status}. The ad was not activated; refund it in Dodo.`
      )
    }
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
  const bonusItems: Array<[LaunchItemType, string | null | undefined]> = [
    ["tool", toolId],
    ["product", productId],
  ]
  for (const [itemType, itemId] of bonusItems) {
    if (!tier || !itemId) continue
    const listing = await applyListingBonusTier({ itemType, itemId, tier })
    if (listing) await finishPaidListing(payment.userId, itemType, listing)
  }

  await runAfterCommit("Cache refresh", () => revalidateCatalog())
}

const pauseAd = async (adId: string) => {
  await deactivateAdWeeks(adId)
  await updateAdStatus(adId, "paused")
}

const createWebhookHandler = () =>
  Webhooks({
    webhookKey: getWebhookKey(),

    onPaymentSucceeded: async (rawPayload: unknown) => {
      const data = getEventData(rawPayload)
      if (!data) return

      const payment = await findPayment("payment.succeeded", data)
      if (!payment) return

      const problem = getPaymentProblem(data, payment)
      if (problem) {
        console.error(
          `[Dodo Webhook] Charge ${data.payment_id} from checkout session ${data.checkout_session_id ?? "none"} does not cover payment ${payment.id}: ${problem}. Nothing was applied; refund it in Dodo.`
        )
        // A charge from another session leaves the payment open for the checkout we opened.
        if (isFromOwnSession(data, payment)) {
          await failPendingPayment({
            id: payment.id,
            dodoPaymentId: data.payment_id,
          })
        }
        return
      }

      if (payment.paymentType === "listing") await settleListing(payment, data)
      else await settleAd(payment, data)
    },

    onPaymentFailed: async (rawPayload: unknown) => {
      const data = getEventData(rawPayload)
      if (!data) return

      const payment = await findPayment("payment.failed", data)
      if (!payment) return

      // A declined card in another session says nothing about the checkout we opened.
      if (payment.dodoCheckoutSessionId && !isFromOwnSession(data, payment)) {
        return
      }

      const failed = await failPendingPayment({
        id: payment.id,
        dodoPaymentId: data.payment_id,
      })
      // Also true on a redelivery, so an ad that could not be paused the first time still is.
      const isFailed = failed !== null || payment.status === "failed"
      if (payment.adId && isFailed) await pauseAd(payment.adId)
    },

    onRefundSucceeded: async (rawPayload: unknown) => {
      const data = getEventData(rawPayload)
      if (!data) return

      const payment = await findRefundedPayment(data)
      if (!payment) return

      // A partial refund is a goodwill gesture or a price correction; the sale itself stands.
      if (data.is_partial && payment.paymentType === "listing") {
        console.warn(
          `[Dodo Webhook] Partial refund of ${data.amount ?? "unknown amount"} (${data.currency ?? payment.currency}, smallest unit) for payment ${payment.id} of ${payment.amount}: the plan was kept`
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

let handleWebhook: ReturnType<typeof createWebhookHandler> | undefined

// Created on the first request, because a build imports this file without the webhook secret.
export const POST = async (request: NextRequest) => {
  handleWebhook ??= createWebhookHandler()
  return handleWebhook(request)
}
