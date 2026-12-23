import {
  EMAIL_OFFER_CAMPAIGN,
  type EmailOfferSource,
  type EmailTemplate,
} from "@/constants/email"
import { PLANS, TIER } from "@/constants/plans"
import { DASHBOARD_LISTING_PARAMS, type SubmitWeek } from "@/constants/routes"
import {
  getDashboardListingsUrl,
  type EmailListing,
} from "@/lib/email/listing-links"
import {
  sendTemplateEmail,
  withHtmlVariant,
  type TemplateVariables,
} from "@/lib/email/send"
import { formatLaunchStart } from "@/utils/iso-weeks"
import { formatWeekDates, getSavedWeek } from "@/utils/launches/week-choice"

const HTTP_CONFLICT = 409
const HTTP_SERVER_ERROR = 500

const offerPlan = PLANS[TIER.PREMIUM]

// Opens the listing's upgrade dialog, which picks the offered week again from live availability.
export const getSoonerOfferUrl = (
  listing: Pick<EmailListing, "itemType" | "slug">,
  source: EmailOfferSource
): string => {
  const url = new URL(
    getDashboardListingsUrl(listing, DASHBOARD_LISTING_PARAMS.UPGRADE)
  )
  Object.entries({ ...EMAIL_OFFER_CAMPAIGN, utm_content: source }).forEach(
    ([key, value]) => url.searchParams.set(key, value)
  )
  return url.href
}

// Everything a template with an offer shows. There is only an offer when a week is booked.
export const getSoonerOfferVariables = (
  listing: EmailListing,
  week: SubmitWeek,
  source: EmailOfferSource
): TemplateVariables => {
  const booked = getSavedWeek(listing) ?? week
  return {
    ...withHtmlVariant("LISTING_NAME", listing.name),
    ACTION_URL: getDashboardListingsUrl(listing),
    BADGE_URL: getDashboardListingsUrl(listing, DASHBOARD_LISTING_PARAMS.BADGE),
    BOOKED_DATES: formatWeekDates(booked),
    BOOKED_GO_LIVE_AT: formatLaunchStart(booked.year, booked.week),
    OFFER_DATES: formatWeekDates(week),
    OFFER_GO_LIVE_AT: formatLaunchStart(week.year, week.week),
    OFFER_PLAN: offerPlan.name,
    OFFER_PRICE: `${offerPlan.price} ${offerPlan.period}`,
    OFFER_URL: getSoonerOfferUrl(listing, source),
  }
}

interface EmailContent {
  template: EmailTemplate
  variables: TemplateVariables
}

// Sends the version with an offer, or the usual email if Resend refuses it, for example because the
// template isn't published yet. The two need different keys, because Resend rejects a used key with
// another body. So the usual email goes out only when the first one was certainly not accepted. After
// a lost answer or a server error it may have been, so that one is sent again under the same key. A
// conflict means that key already sent it.
export const sendOfferEmail = async ({
  to,
  offer,
  usual,
  idempotencyKey,
}: {
  to: string
  offer: EmailContent
  usual: EmailContent
  idempotencyKey: string
}): Promise<boolean> => {
  const failure: { status: number | null } = { status: null }
  const sendOffer = () =>
    sendTemplateEmail({
      to,
      ...offer,
      idempotencyKey: `${idempotencyKey}/sooner-offer`,
      onFailure: (status) => {
        failure.status = status
      },
    })

  const isUnclear = () =>
    failure.status === null || failure.status >= HTTP_SERVER_ERROR

  if (await sendOffer()) return true
  if (isUnclear() && (await sendOffer())) return true
  if (isUnclear() || failure.status === HTTP_CONFLICT) return false
  return sendTemplateEmail({ to, ...usual, idempotencyKey })
}
