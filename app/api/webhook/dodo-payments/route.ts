import { revalidatePath } from "next/cache"
import { after, type NextRequest } from "next/server"
import { Webhooks } from "@dodopayments/nextjs"
import type { Payment } from "@/db/schema"
import { generateAndSaveLaunchBlog } from "@/lib/ai/launch-blog-service"
import {
  failPendingPayment,
  getPaymentById,
  getPaymentByDodoPaymentId,
} from "@/db/queries/payments"
import { failAdPayment, settleAdPayment } from "@/db/queries/payments/settle-ad"
import {
  closeRefund,
  getPaymentByRefundDue,
  refuseCharge,
} from "@/db/queries/payments/refunds-due"
import {
  refundPayment,
  settleListingPayment,
  type SettledListing,
} from "@/db/queries/payments/settle-listing"
import {
  getPaymentProblem,
  isFromOwnSession,
  type PaidEventData,
} from "@/lib/payments/verify-webhook-payment"
import { updateAdStatus, deactivateAdWeeks } from "@/db/queries/ads"
import { revalidateCatalog, revalidateUpcoming } from "@/lib/cache/revalidate"
import { getUserContact } from "@/db/queries/users/get-profile"
import {
  sendPaidLaunchConfirmedEmail,
  sendSubmissionReceivedEmail,
} from "@/lib/email/submission"
import { hasLaunched } from "@/lib/catalog/visibility"
import { SUBMISSION_STATUS } from "@/constants/moderation"
import { REFUND_DUE_KIND } from "@/constants/payments"
import { ROUTES } from "@/constants/routes"
import type { RefundDue } from "@/utils/payments/refunds-due"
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
// is used only for a settled payment whose charge id was never recorded. The refund of a charge that
// was noted as owed closes that note and changes nothing else.
const findRefundedPayment = async (
  data: DodoWebhookData
): Promise<Payment | null> => {
  const charged = data.payment_id
    ? await getPaymentByDodoPaymentId(data.payment_id)
    : null
  if (charged) return charged

  const owed = data.payment_id
    ? await getPaymentByRefundDue(data.payment_id)
    : null
  if (owed && data.payment_id) {
    if (!data.is_partial) await closeRefund(owed.id, data.payment_id)
    return null
  }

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
// email waits for the payment to land. A listing that is approved but not live yet may have moved to
// another week, so its maker is told the plan and date. Upgrades of live listings send nothing.
const confirmPaidSubmission = async (
  userId: string | null,
  itemType: LaunchItemType,
  listing: SettledListing
) => {
  const isPending = listing.status === SUBMISSION_STATUS.PENDING
  const isScheduled =
    listing.status === SUBMISSION_STATUS.APPROVED && !hasLaunched(listing)
  if (!userId || !(isPending || isScheduled)) return
  const contact = await getUserContact(userId)
  if (!contact?.email) return
  const email = { to: contact.email, listing: { ...listing, itemType } }
  await (isPending
    ? sendSubmissionReceivedEmail(email)
    : sendPaidLaunchConfirmedEmail(email))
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

const logSettlement = (
  paymentId: string,
  { outcome, refundDue }: { outcome: string; refundDue: RefundDue | null }
) => {
  if (refundDue) {
    const { chargeId, kind, reason } = refundDue
    const action =
      kind === REFUND_DUE_KIND.CHECK ? "Check whether to refund" : "Refund"
    console.error(
      `[Dodo Webhook] ${action} charge ${chargeId} of payment ${paymentId} in Dodo: ${reason}`
    )
  } else if (outcome === "not-open") {
    console.warn(
      `[Dodo Webhook] Skipped: payment ${paymentId} was already settled`
    )
  }
}

const settleListing = async (payment: Payment, data: DodoWebhookData) => {
  const settlement = await settleListingPayment({
    paymentId: payment.id,
    dodoPaymentId: data.payment_id,
    dodoCustomerId: data.customer?.customer_id,
  })
  logSettlement(payment.id, settlement)
  if (settlement.outcome !== "applied") return

  const { itemType, listing, blogSlug } = settlement
  await finishPaidListing(payment.userId, itemType, listing, blogSlug)
}

const settleAd = async (payment: Payment, data: DodoWebhookData) => {
  const settlement = await settleAdPayment({
    paymentId: payment.id,
    dodoPaymentId: data.payment_id,
    dodoCustomerId: data.customer?.customer_id,
  })
  logSettlement(payment.id, settlement)
  if (settlement.outcome !== "applied") return

  const { upgrade } = settlement
  if (upgrade) {
    await finishPaidListing(payment.userId, upgrade.itemType, upgrade.listing)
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
        const refundDue = await refuseCharge({
          paymentId: payment.id,
          chargeId: data.payment_id,
          reason: `the charge does not cover the payment, ${problem}`,
          isOwnSession: isFromOwnSession(data, payment),
        })
        logSettlement(payment.id, { outcome: "not-open", refundDue })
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

      if (payment.adId) {
        await failAdPayment({
          paymentId: payment.id,
          dodoPaymentId: data.payment_id,
        })
        return
      }
      await failPendingPayment({
        id: payment.id,
        dodoPaymentId: data.payment_id,
      })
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
        isPartial: data.is_partial,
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
