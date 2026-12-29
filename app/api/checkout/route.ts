import { type NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { checkoutRequestSchema } from "@/lib/validation/payment"
import {
  AD_PRICING,
  AD_SLOTS_PER_WEEK,
  AD_MAX_WEEKS_PER_PRODUCT,
  AD_TRACKING_RATE_LIMIT,
  type AdPlacement,
  getAdDodoProductId,
} from "@/constants/ads"
import { LAUNCH_PACK, getPackDodoProductId } from "@/constants/launch-pack"
import { PLANS, type Tier, getPlanDodoProductId } from "@/constants/plans"
import { REWARD_TIER, REWARD_UNAVAILABLE_CODE } from "@/constants/rewards"
import { SITE_CONFIG } from "@/constants/site"
import { ROUTES } from "@/constants/routes"
import {
  createAd,
  createAdWeeks,
  getProductAdWeekCount,
  updateAdStatus,
  deactivateAdWeeks,
  cancelPendingAdsForProduct,
} from "@/db/queries/ads"
import {
  createPayment,
  updatePaymentStatus,
  getPaymentByIdempotencyKey,
  updatePaymentDodoSession,
  cancelPendingPaymentsByAdIds,
} from "@/db/queries/payments"
import { LaunchSlotError } from "@/db/queries/launches/book"
import {
  RewardUnavailableError,
  resolveCheckoutDiscount,
  type CheckoutDiscount,
} from "@/db/queries/rewards/use-reward"
import { resolveListingPurchase } from "@/db/queries/payments/listing-purchase"
import { lockAndCountAdSlots } from "@/db/queries/ads/slots"
import { createDodoCheckoutSession } from "@/lib/payments/dodo"
import { getAdBonusTier, getAdDiscountInCents } from "@/utils/ads/bonus"
import type { RequestedWeek } from "@/utils/launches/paid-week"
import { buildPackPurchase } from "@/utils/payments/pack"
import { getISOWeekRange } from "@/utils/iso-weeks"
import { db } from "@/db"
import { tools, products, type NewPayment } from "@/db/schema"
import { eq, and } from "drizzle-orm"
import { getClientIp } from "@/lib/rate-limit"
import { isRateLimitedDb } from "@/lib/rate-limit-db"

export const POST = async (req: NextRequest) => {
  try {
    const session = await auth.api.getSession({ headers: req.headers })

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in to proceed with payment." },
        { status: 401 }
      )
    }

    const user = session.user
    const ip = getClientIp(req)

    if (
      await isRateLimitedDb(
        `checkout:${user.id}:${ip}`,
        AD_TRACKING_RATE_LIMIT.CHECKOUT_WINDOW_MS,
        AD_TRACKING_RATE_LIMIT.CHECKOUT_MAX_ATTEMPTS
      )
    ) {
      return NextResponse.json(
        {
          error:
            "Too many checkout requests. Please wait a moment before trying again.",
        },
        { status: 429 }
      )
    }

    const body = await req.json()
    const parsed = checkoutRequestSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 422 }
      )
    }

    const idempotencyKey =
      req.headers.get("x-idempotency-key") ||
      req.headers.get("idempotency-key") ||
      parsed.data.idempotencyKey ||
      null

    if (idempotencyKey) {
      const existingPayment = await getPaymentByIdempotencyKey(
        idempotencyKey,
        user.id
      )
      if (existingPayment) {
        if (existingPayment.status === "succeeded") {
          return NextResponse.json(
            { error: "This payment has already been completed." },
            { status: 400 }
          )
        }
        if (
          existingPayment.checkoutUrl &&
          existingPayment.dodoCheckoutSessionId
        ) {
          return NextResponse.json({
            checkoutUrl: existingPayment.checkoutUrl,
            sessionId: existingPayment.dodoCheckoutSessionId,
            paymentId: existingPayment.id,
            adId: existingPayment.adId ?? undefined,
          })
        }
      }
    }

    if (parsed.data.paymentType === "ad") {
      const { placement, toolId, productId, selectedWeeks, ctaText } =
        parsed.data

      // Validate the linked submission belongs to the user
      if (toolId) {
        const [tool] = await db
          .select({
            id: tools.id,
            submitterId: tools.submitterId,
            status: tools.status,
          })
          .from(tools)
          .where(and(eq(tools.id, toolId), eq(tools.isDeleted, false)))
          .limit(1)

        if (
          !tool ||
          tool.submitterId !== user.id ||
          tool.status !== "approved"
        ) {
          return NextResponse.json(
            { error: "Tool not found, not owned by you, or not yet approved" },
            { status: 403 }
          )
        }
      }

      if (productId) {
        const [product] = await db
          .select({
            id: products.id,
            submitterId: products.submitterId,
            status: products.status,
          })
          .from(products)
          .where(and(eq(products.id, productId), eq(products.isDeleted, false)))
          .limit(1)

        if (
          !product ||
          product.submitterId !== user.id ||
          product.status !== "approved"
        ) {
          return NextResponse.json(
            {
              error: "Product not found, not owned by you, or not yet approved",
            },
            { status: 403 }
          )
        }
      }

      // Sort weeks deterministically to prevent deadlocks when locking
      const sortedWeeks = [...selectedWeeks].sort((a, b) =>
        a.isoYear !== b.isoYear ? a.isoYear - b.isoYear : a.isoWeek - b.isoWeek
      )

      // Transaction: Advisory lock weeks, verify capacity, and insert ad + ad_weeks + payment atomically
      let dbResult
      try {
        dbResult = await db.transaction(async (tx) => {
          // 0. Cancel any previous pending ads for the same product+placement
          const cancelledAdIds = await cancelPendingAdsForProduct(
            {
              userId: user.id,
              placement: placement as AdPlacement,
              toolId: toolId ?? null,
              productId: productId ?? null,
            },
            tx
          )

          if (cancelledAdIds.length > 0) {
            await cancelPendingPaymentsByAdIds(cancelledAdIds, tx)
          }

          // 1. Acquire transaction-level advisory locks & check real-time availability
          for (const week of sortedWeeks) {
            const usedSlots = await lockAndCountAdSlots(tx, {
              placement: placement as AdPlacement,
              isoYear: week.isoYear,
              isoWeek: week.isoWeek,
            })
            if (usedSlots >= AD_SLOTS_PER_WEEK) {
              throw new Error(`WEEK_FULL:${week.isoYear}:${week.isoWeek}`)
            }
          }

          // 2. Check 6-week cap per product+placement inside transaction
          const existingWeekCount = await getProductAdWeekCount(
            {
              placement: placement as AdPlacement,
              toolId: toolId ?? null,
              productId: productId ?? null,
            },
            tx
          )

          if (
            existingWeekCount + selectedWeeks.length >
            AD_MAX_WEEKS_PER_PRODUCT
          ) {
            throw new Error(`PRODUCT_CAP_EXCEEDED:${existingWeekCount}`)
          }

          // 3. Calculate pricing & discounts inside transaction
          const pricing = AD_PRICING[placement as AdPlacement]
          const weekCount = selectedWeeks.length
          const subtotalInCents = weekCount * pricing.pricePerWeekInCents

          const tierBonusApplied = getAdBonusTier(
            placement as AdPlacement,
            weekCount
          )
          const discountInCents = getAdDiscountInCents(
            tierBonusApplied,
            await getItemCurrentTier(toolId, productId, tx)
          )

          const totalInCents = Math.max(0, subtotalInCents - discountInCents)

          // 4. Create ad record
          const ad = await createAd(
            {
              userId: user.id,
              toolId: toolId ?? null,
              productId: productId ?? null,
              placement: placement as AdPlacement,
              ctaText: ctaText || "Learn More",
              status: "pending_payment",
              totalWeeks: weekCount,
              totalAmount: totalInCents,
              discountAmount: discountInCents,
              tierBonusApplied,
            },
            tx
          )

          // 5. Create ad_weeks records
          const adWeekRecords = selectedWeeks.map((w) => {
            const { startDate, endDate } = getISOWeekRange(w.isoYear, w.isoWeek)
            return {
              adId: ad.id,
              placement: placement as AdPlacement,
              isoYear: w.isoYear,
              isoWeek: w.isoWeek,
              startDate,
              endDate,
              status: "pending_payment" as const,
            }
          })

          await createAdWeeks(adWeekRecords, tx)

          // 6. Create payment record
          const payment = await createPayment(
            {
              userId: user.id,
              paymentType: "ad",
              adId: ad.id,
              toolId: toolId ?? null,
              productId: productId ?? null,
              tier: tierBonusApplied ?? null,
              amount: totalInCents,
              currency: "USD",
              status: "pending",
              idempotencyKey: idempotencyKey ?? undefined,
              metadata: JSON.stringify({
                placement,
                weekCount,
                selectedWeeks,
                adId: ad.id,
                tierBonusApplied,
                discountInCents,
                dodoProductId: getAdDodoProductId(placement as AdPlacement),
              }),
            },
            tx
          )

          return {
            ad,
            payment,
            totalInCents,
            discountInCents,
            weekCount,
            tierBonusApplied,
          }
        })
      } catch (txError: any) {
        if (typeof txError?.message === "string") {
          if (txError.message.startsWith("WEEK_FULL:")) {
            const [, yr, wk] = txError.message.split(":")
            return NextResponse.json(
              {
                error: `Week ${wk} of ${yr} was just booked and has no remaining slots. Please choose another week.`,
              },
              { status: 400 }
            )
          }
          if (txError.message.startsWith("PRODUCT_CAP_EXCEEDED:")) {
            const [, count] = txError.message.split(":")
            return NextResponse.json(
              {
                error: `Maximum ${AD_MAX_WEEKS_PER_PRODUCT} weeks allowed per product per placement. You have ${count} weeks already booked.`,
              },
              { status: 400 }
            )
          }
        }

        // Check if unique constraint on idempotency key caused error
        if (idempotencyKey && txError?.code === "23505") {
          const existing = await getPaymentByIdempotencyKey(
            idempotencyKey,
            user.id
          )
          if (existing?.checkoutUrl && existing.dodoCheckoutSessionId) {
            return NextResponse.json({
              checkoutUrl: existing.checkoutUrl,
              sessionId: existing.dodoCheckoutSessionId,
              paymentId: existing.id,
              adId: existing.adId ?? undefined,
            })
          }
        }

        throw txError
      }

      const {
        ad,
        payment,
        totalInCents,
        discountInCents,
        weekCount,
        tierBonusApplied,
      } = dbResult

      const adProductId = getAdDodoProductId(placement as AdPlacement)

      if (!adProductId) {
        console.error(`Missing Dodo Product ID for placement: ${placement}`)
        await updatePaymentStatus({ id: payment.id, status: "failed" })
        await updateAdStatus(ad.id, "paused")
        await deactivateAdWeeks(ad.id)
        return NextResponse.json(
          {
            error:
              "Ad product configuration is missing. Please contact support.",
          },
          { status: 500 }
        )
      }

      // External Dodo checkout call (executed outside DB transaction)
      try {
        const dodoSession = await createDodoCheckoutSession({
          productCart: [
            {
              product_id: adProductId,
              quantity: 1,
              amount: totalInCents,
            },
          ],
          customer: {
            email: user.email,
            name: user.name,
          },
          billingCurrency: "USD",
          featureFlags: {
            allow_currency_selection: false,
          },
          metadata: {
            paymentId: payment.id,
            adId: ad.id,
            userId: user.id,
            paymentType: "ad",
            placement,
            weekCount,
            tierBonusApplied: tierBonusApplied ?? "",
            discountInCents,
          },
        })

        await updatePaymentDodoSession({
          id: payment.id,
          dodoCheckoutSessionId: dodoSession.session_id,
          checkoutUrl: dodoSession.checkout_url,
        })

        return NextResponse.json({
          checkoutUrl: dodoSession.checkout_url,
          sessionId: dodoSession.session_id,
          paymentId: payment.id,
          adId: ad.id,
        })
      } catch (dodoError) {
        console.error("Dodo session creation error:", dodoError)
        await updatePaymentStatus({ id: payment.id, status: "failed" })
        await updateAdStatus(ad.id, "paused")
        await deactivateAdWeeks(ad.id)
        return NextResponse.json(
          {
            error:
              "Unable to reach payment provider. Please try again in a few moments.",
          },
          { status: 502 }
        )
      }
    }

    if (parsed.data.paymentType === "pack") {
      const { returnToSubmit } = parsed.data
      const packProductId = getPackDodoProductId()
      if (!packProductId) return unavailable(LAUNCH_PACK.name)

      const origin = req.nextUrl.origin || SITE_CONFIG.url
      return await openCheckout({
        user,
        idempotencyKey,
        dodoProductId: packProductId,
        amount: LAUNCH_PACK.priceInCents,
        // The plan stays on the pack: a paid row with a plan and no listing is a single launch credit.
        payment: { tier: null },
        metadata: { packPurchase: buildPackPurchase() },
        providerMetadata: { isPack: "true" },
        getReturnUrl: () =>
          `${origin}${returnToSubmit ? ROUTES.SUBMIT_PACK_RETURN(LAUNCH_PACK.tier) : ROUTES.DASHBOARD_PACK_RETURN}`,
      })
    }

    // Listing payment (Premium / Premium+)
    const {
      itemType,
      itemId,
      tier,
      returnToSubmit,
      launchYear,
      launchWeek,
      rewardId,
    } = parsed.data
    const plan = PLANS[tier as Tier]

    if (!plan || plan.priceInCents <= 0) {
      return NextResponse.json(
        { error: "Invalid plan selected for listing checkout" },
        { status: 400 }
      )
    }

    const listingProductId = getPlanDodoProductId(plan.id)
    if (!listingProductId) {
      console.error(`Missing Dodo Product ID for plan tier: ${plan.id}`)
      return unavailable(plan.name)
    }

    let requestedWeek: RequestedWeek | null
    try {
      requestedWeek = await resolveListingPurchase({
        userId: user.id,
        itemType,
        itemId,
        tier,
        launchYear,
        launchWeek,
      })
    } catch (purchaseError) {
      if (!(purchaseError instanceof LaunchSlotError)) throw purchaseError
      return NextResponse.json(
        { error: purchaseError.message },
        { status: purchaseError.status }
      )
    }

    let discount: CheckoutDiscount | null
    try {
      discount = rewardId
        ? await resolveCheckoutDiscount({
            userId: user.id,
            rewardId,
            tier,
            itemType,
            itemId,
          })
        : null
    } catch (rewardError) {
      if (!(rewardError instanceof RewardUnavailableError)) throw rewardError
      return NextResponse.json(
        { error: rewardError.message, code: REWARD_UNAVAILABLE_CODE },
        { status: 409 }
      )
    }

    const origin = req.nextUrl.origin || SITE_CONFIG.url
    return await openCheckout({
      user,
      idempotencyKey,
      dodoProductId: listingProductId,
      amount: discount?.amount ?? plan.priceInCents,
      discount: discount
        ? { code: discount.code, fullPrice: plan.priceInCents }
        : undefined,
      // Reward codes work on this plan, and Dodo may show them, so nobody can type one in.
      allowsTypedCode: tier !== REWARD_TIER,
      payment: {
        tier,
        toolId: itemType === "tool" && itemId ? itemId : null,
        productId: itemType === "product" && itemId ? itemId : null,
      },
      metadata: {
        itemType: itemType ?? null,
        itemId: itemId ?? null,
        tier,
        isPreSubmit: !itemId,
        ...(requestedWeek && { requestedWeek }),
        ...(discount && { rewardId: discount.rewardId }),
      },
      providerMetadata: {
        itemType: itemType ?? "",
        itemId: itemId ?? "",
        tier,
        isPreSubmit: itemId ? "false" : "true",
      },
      getReturnUrl: (paymentId) =>
        !itemId
          ? `${origin}${ROUTES.SUBMIT_PREPAID_RETURN(paymentId, tier)}`
          : !itemType || !returnToSubmit
            ? `${origin}${ROUTES.DASHBOARD_UPGRADE_RETURN(itemId, itemType ?? "product", tier)}`
            : `${origin}${ROUTES.SUBMIT_LAUNCH_RESULT(itemId, itemType, tier, requestedWeek ?? undefined)}`,
    })
  } catch (error) {
    console.error("Checkout creation error:", error)
    return NextResponse.json(
      {
        error:
          "Something went wrong while creating your checkout session. Please try again.",
      },
      { status: 500 }
    )
  }
}

const unavailable = (name: string) =>
  NextResponse.json(
    {
      error: `${name} can't be bought right now. You have not been charged. Please try again later or contact ${SITE_CONFIG.supportEmail}.`,
    },
    { status: 503 }
  )

// Stores a pending listing payment, then opens the provider's checkout for it.
const openCheckout = async ({
  user,
  idempotencyKey,
  dodoProductId,
  amount,
  discount,
  allowsTypedCode = true,
  payment: details,
  metadata,
  providerMetadata,
  getReturnUrl,
}: {
  user: { id: string; email: string; name: string }
  idempotencyKey: string | null
  dodoProductId: string
  // What the buyer pays, after any discount.
  amount: number
  // Dodo takes the discount off the full price itself.
  discount?: { code: string; fullPrice: number }
  allowsTypedCode?: boolean
  payment: Pick<NewPayment, "tier" | "toolId" | "productId">
  metadata: Record<string, unknown>
  providerMetadata: Record<string, string>
  getReturnUrl: (paymentId: string) => string
}): Promise<NextResponse> => {
  let payment
  try {
    payment = await createPayment({
      ...details,
      userId: user.id,
      paymentType: "listing",
      amount,
      currency: "USD",
      status: "pending",
      idempotencyKey: idempotencyKey ?? undefined,
      metadata: JSON.stringify({ ...metadata, dodoProductId }),
    })
  } catch (error) {
    // Two requests with one idempotency key: the first one's checkout is returned to both.
    const existing =
      idempotencyKey && isUniqueViolation(error)
        ? await getPaymentByIdempotencyKey(idempotencyKey, user.id)
        : null
    if (!existing?.checkoutUrl || !existing.dodoCheckoutSessionId) throw error
    return NextResponse.json({
      checkoutUrl: existing.checkoutUrl,
      sessionId: existing.dodoCheckoutSessionId,
      paymentId: existing.id,
    })
  }

  try {
    const dodoSession = await createDodoCheckoutSession({
      productCart: [
        {
          product_id: dodoProductId,
          quantity: 1,
          amount: discount?.fullPrice ?? amount,
        },
      ],
      customer: { email: user.email, name: user.name },
      returnUrl: getReturnUrl(payment.id),
      billingCurrency: "USD",
      discountCodes: discount && [discount.code],
      featureFlags: {
        allow_currency_selection: false,
        ...(!allowsTypedCode && { allow_discount_code: false }),
      },
      metadata: {
        paymentId: payment.id,
        userId: user.id,
        paymentType: "listing",
        ...providerMetadata,
      },
    })

    await updatePaymentDodoSession({
      id: payment.id,
      dodoCheckoutSessionId: dodoSession.session_id,
      checkoutUrl: dodoSession.checkout_url,
    })

    return NextResponse.json({
      checkoutUrl: dodoSession.checkout_url,
      sessionId: dodoSession.session_id,
      paymentId: payment.id,
    })
  } catch (dodoError) {
    console.error("Dodo session creation error:", dodoError)
    await updatePaymentStatus({ id: payment.id, status: "failed" })
    return NextResponse.json(
      {
        error:
          "Unable to reach payment provider. Please try again in a few moments.",
      },
      { status: 502 }
    )
  }
}

const isUniqueViolation = (error: unknown): boolean =>
  [error, (error as Error | undefined)?.cause].some(
    (item) => (item as { code?: string } | undefined)?.code === "23505"
  )

const getItemCurrentTier = async (
  toolId?: string,
  productId?: string,
  client: any = db
): Promise<Tier | null> => {
  if (toolId) {
    const [tool] = await client
      .select({ tier: tools.tier })
      .from(tools)
      .where(and(eq(tools.id, toolId), eq(tools.isDeleted, false)))
      .limit(1)
    return (tool?.tier as Tier) ?? null
  }
  if (productId) {
    const [product] = await client
      .select({ tier: products.tier })
      .from(products)
      .where(and(eq(products.id, productId), eq(products.isDeleted, false)))
      .limit(1)
    return (product?.tier as Tier) ?? null
  }
  return null
}
