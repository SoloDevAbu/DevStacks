import {
  EMAIL_FALLBACK,
  EMAIL_OFFER_SOURCE,
  EMAIL_TEMPLATE,
} from "@/constants/email"
import {
  DASHBOARD_LISTING_PARAMS,
  formatWeekParam,
  type SubmitWeek,
} from "@/constants/routes"
import { PLANS, TIER, isPaidTier, type Tier } from "@/constants/plans"
import { escapeHtml, sendTemplateEmail, withHtmlVariant } from "@/lib/email/send"
import {
  formatEmailLaunchWeek,
  getDashboardListingsUrl,
  getPublicListingUrl,
  type EmailListing,
} from "@/lib/email/listing-links"
import { getSoonerOfferVariables, sendOfferEmail } from "@/lib/email/sooner-offer"
import { formatLaunchStart } from "@/utils/iso-weeks"
import { getSavedWeek } from "@/utils/launches/week-choice"

interface SubmissionReceivedEmail {
  to: string
  listing: EmailListing & { id: string; tier: string }
  // The earlier paid week to offer. Ignored for a paid listing.
  soonerWeek?: SubmitWeek | null
}

const premiumPlan = PLANS[TIER.PREMIUM]

// Resend templates have no loops, so the feature list is rendered here from the plan config.
const premiumFeatureVariables = () => ({
  PREMIUM_PRICE: `${premiumPlan.price} ${premiumPlan.period}`,
  PREMIUM_FEATURES: premiumPlan.features.map((feature) => `- ${feature}`).join("\n"),
  PREMIUM_FEATURES_HTML: `<table role="presentation" cellpadding="0" cellspacing="0" border="0">${premiumPlan.features
    .map(
      (feature) =>
        `<tr><td style="padding-top:2px;padding-bottom:2px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:22px;color:#44403c;">&#8212;&nbsp;${escapeHtml(feature)}</td></tr>`
    )
    .join("")}</table>`,
})

const planName = (tier: string) => {
  const plan = PLANS[(tier in PLANS ? tier : TIER.FREE) as Tier]
  return isPaidTier(tier) ? plan.name : `${plan.name}${EMAIL_FALLBACK.FREE_PLAN_SUFFIX}`
}

export const sendSubmissionReceivedEmail = async ({
  to,
  listing,
  soonerWeek,
}: SubmissionReceivedEmail) => {
  const idempotencyKey = `submission-received/${listing.id}/${listing.tier}`
  const variables = {
    ...withHtmlVariant("LISTING_NAME", listing.name),
    PLAN_NAME: planName(listing.tier),
    LAUNCH_WEEK: formatEmailLaunchWeek(listing),
    ACTION_URL: getDashboardListingsUrl(listing),
  }

  if (isPaidTier(listing.tier)) {
    await sendTemplateEmail({
      to,
      template: EMAIL_TEMPLATE.SUBMISSION_RECEIVED,
      variables,
      idempotencyKey,
    })
    return
  }

  const usual = {
    template: EMAIL_TEMPLATE.SUBMISSION_RECEIVED_FREE,
    variables: {
      ...variables,
      ...premiumFeatureVariables(),
      UPGRADE_URL: getDashboardListingsUrl(listing, DASHBOARD_LISTING_PARAMS.UPGRADE),
      BADGE_URL: getDashboardListingsUrl(listing, DASHBOARD_LISTING_PARAMS.BADGE),
    },
  }
  if (!soonerWeek) {
    await sendTemplateEmail({ to, ...usual, idempotencyKey })
    return
  }

  await sendOfferEmail({
    to,
    usual,
    offer: {
      template: EMAIL_TEMPLATE.SUBMISSION_RECEIVED_FREE_SOONER,
      variables: getSoonerOfferVariables(listing, soonerWeek, EMAIL_OFFER_SOURCE.SUBMISSION),
    },
    idempotencyKey,
  })
}

// For a listing that was approved before its maker paid, so no review email will follow.
export const sendPaidLaunchConfirmedEmail = async ({
  to,
  listing,
}: Pick<SubmissionReceivedEmail, "to" | "listing">) => {
  const week = getSavedWeek(listing)
  if (!week) return

  await sendTemplateEmail({
    to,
    template: EMAIL_TEMPLATE.PAID_LAUNCH_CONFIRMED,
    variables: {
      ...withHtmlVariant("LISTING_NAME", listing.name),
      PLAN_NAME: planName(listing.tier),
      GO_LIVE_AT: formatLaunchStart(week.year, week.week),
      LISTING_URL: getPublicListingUrl(listing),
      ACTION_URL: getDashboardListingsUrl(listing),
    },
    idempotencyKey: `paid-launch-confirmed/${listing.id}/${listing.tier}/${formatWeekParam(week)}`,
  })
}
