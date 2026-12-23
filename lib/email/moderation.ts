import {
  EMAIL_FALLBACK,
  EMAIL_OFFER_SOURCE,
  EMAIL_TEMPLATE,
  MODERATION_EMAIL_KIND,
  type EmailTemplate,
  type ModerationEmailKind,
} from "@/constants/email"
import { DASHBOARD_LISTING_PARAMS, type SubmitWeek } from "@/constants/routes"
import { hasLaunched } from "@/lib/catalog/visibility"
import { formatLaunchStart } from "@/utils/iso-weeks"
import { sendTemplateEmail, withHtmlVariant, type TemplateVariables } from "@/lib/email/send"
import {
  formatEmailLaunchWeek,
  getDashboardListingsUrl,
  getListingEditUrl,
  getPublicListingUrl,
  type EmailListing,
} from "@/lib/email/listing-links"
import { getSoonerOfferVariables, sendOfferEmail } from "@/lib/email/sooner-offer"

interface ModerationEmail {
  to: string
  kind: ModerationEmailKind
  // Unique per moderation decision; part of the idempotency key so retries never double-send.
  eventId: string
  listing: EmailListing
  reviewNote?: string | null
  // The earlier paid week to offer. Used only when an approved listing is still waiting for its week.
  soonerWeek?: SubmitWeek | null
}

const reviewNoteVariables = (reviewNote?: string | null) =>
  withHtmlVariant("REVIEW_NOTE", reviewNote?.trim() || EMAIL_FALLBACK.REVIEW_NOTE)

// Scheduled approved listings have a view-only public preview page, while live launches also
// have voting enabled. Approval emails point scheduled makers to their dashboard to manage badges.
const buildEmail = ({ kind, listing, reviewNote }: ModerationEmail): {
  template: EmailTemplate
  variables: TemplateVariables
} => {
  const base = withHtmlVariant("LISTING_NAME", listing.name)
  const isLive = hasLaunched(listing)
  const publicUrl = getPublicListingUrl(listing)
  const viewUrl = isLive ? publicUrl : getDashboardListingsUrl(listing)

  switch (kind) {
    case MODERATION_EMAIL_KIND.SUBMISSION_APPROVED: {
      // Approval is when makers are most likely to add the badge, which links back to the site.
      const approved = {
        ...base,
        BADGE_URL: getDashboardListingsUrl(listing, DASHBOARD_LISTING_PARAMS.BADGE),
      }
      if (isLive || !listing.launchYear || !listing.launchWeek) {
        return {
          template: EMAIL_TEMPLATE.SUBMISSION_APPROVED_LIVE,
          variables: { ...approved, ACTION_URL: getPublicListingUrl(listing) },
        }
      }
      return {
        template: EMAIL_TEMPLATE.SUBMISSION_APPROVED_SCHEDULED,
        variables: {
          ...approved,
          GO_LIVE_AT: formatLaunchStart(listing.launchYear, listing.launchWeek),
          LAUNCH_WEEK: formatEmailLaunchWeek(listing),
          LISTING_URL: getPublicListingUrl(listing),
          ACTION_URL: viewUrl,
        },
      }
    }
    case MODERATION_EMAIL_KIND.SUBMISSION_REJECTED:
      return {
        template: EMAIL_TEMPLATE.SUBMISSION_REJECTED,
        variables: { ...base, ...reviewNoteVariables(reviewNote), ACTION_URL: getListingEditUrl(listing) },
      }
    case MODERATION_EMAIL_KIND.EDIT_APPROVED:
      return { template: EMAIL_TEMPLATE.EDIT_APPROVED, variables: { ...base, ACTION_URL: publicUrl } }
    case MODERATION_EMAIL_KIND.EDIT_REJECTED:
      return {
        template: EMAIL_TEMPLATE.EDIT_REJECTED,
        variables: { ...base, ...reviewNoteVariables(reviewNote), ACTION_URL: getListingEditUrl(listing) },
      }
  }
}

export const sendModerationEmail = async (email: ModerationEmail) => {
  const { to, kind, eventId, listing, soonerWeek } = email
  const usual = buildEmail(email)
  const idempotencyKey = `moderation/${kind}/${eventId}`

  if (!soonerWeek || usual.template !== EMAIL_TEMPLATE.SUBMISSION_APPROVED_SCHEDULED) {
    await sendTemplateEmail({ to, ...usual, idempotencyKey })
    return
  }

  await sendOfferEmail({
    to,
    usual,
    offer: {
      template: EMAIL_TEMPLATE.SUBMISSION_APPROVED_SCHEDULED_SOONER,
      variables: {
        ...getSoonerOfferVariables(listing, soonerWeek, EMAIL_OFFER_SOURCE.APPROVAL),
        LISTING_URL: getPublicListingUrl(listing),
      },
    },
    idempotencyKey,
  })
}
