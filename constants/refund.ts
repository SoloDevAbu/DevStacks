import { SITE_CONFIG } from "@/constants/site"
import { ROUTES } from "@/constants/routes"
import { LAUNCH_PACK } from "@/constants/launch-pack"
import { PLANS, TIER } from "@/constants/plans"
import {
  LISTING_REFUND_RULE,
  REFUND_EXCEPTIONS,
  REFUND_MINUS_FEES,
} from "@/constants/listing-refund"

const ABUSE_ITEM_NUMBER = 8

export interface RefundItem {
  id: string
  number: number
  title: string
  content: string
  bulletPoints?: string[]
}

export interface RefundCategory {
  id: string
  title: string
  description: string
  headerThemeKey: "directory" | "protocols" | "legal"
  items: RefundItem[]
}

const PREMIUM = PLANS[TIER.PREMIUM]
const PREMIUM_PLUS = PLANS[TIER.PREMIUM_PLUS]

export const REFUND_UPDATED_ON = "2026-12-27"

export const REFUND_LAST_UPDATED = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
}).format(new Date(REFUND_UPDATED_ON))

export const REFUND_SUMMARY = `Free listings cost nothing. ${PREMIUM.name} and ${PREMIUM_PLUS.name} listings are not refunded once submitted, ${REFUND_EXCEPTIONS}, or if we reject the listing. Sponsorships follow their own cancellation rules.`

export const REFUND_CATEGORIES: RefundCategory[] = [
  {
    id: "directory-policy-and-free-submissions",
    title: "Listings",
    description: `Free listings, and refunds for the paid ${PREMIUM.name} and ${PREMIUM_PLUS.name} plans.`,
    headerThemeKey: "directory",
    items: [
      {
        id: "policy-overview",
        number: 1,
        title: "What this policy covers",
        content: `Submitting a product or developer tool to ${SITE_CONFIG.name} is free and needs no card. We sell two kinds of optional extras: the one-time listing plans ${PREMIUM.name} (${PREMIUM.price}) and ${PREMIUM_PLUS.name} (${PREMIUM_PLUS.price}), and sponsorships, which are ad placements booked by the week. Each has its own refund rule below.\n\nRead this policy together with our Terms of Service (${ROUTES.TERMS}) and Pricing page (${ROUTES.PRICING}).`,
      },
      {
        id: "free-directory-listings",
        number: 2,
        title: "Free listings and gifted upgrades",
        content: `Free listings cost nothing, so there is nothing to refund. The First 50 launch promotion, which gave the earliest approved launches a free lifetime ${PREMIUM.name} upgrade, ended on November 20, 2026. Those upgrades cost $0, so no refund applies to them.`,
      },
      {
        id: "paid-listing-plans",
        number: 3,
        title: `${PREMIUM.name} and ${PREMIUM_PLUS.name} listings`,
        content: `${LISTING_REFUND_RULE} The rule is the same for both plans.`,
        bulletPoints: [
          "The rule applies from the moment you submit, whether or not the launch has gone live. It also applies when you upgrade a listing you submitted earlier.",
          `If we reject your submission, you can fix it and send it again, or ask for a refund. In that case ${REFUND_MINUS_FEES}. The only exception is fraud or abuse, as described in section ${ABUSE_ITEM_NUMBER}.`,
          "If you were charged twice or charged by mistake, tell us and we refund that charge.",
          "Until the launch goes live, you can move it to another launch week from your dashboard.",
          `If you paid for a plan and have not used it on a listing yet, you can still ask for a refund. In that case too, ${REFUND_MINUS_FEES}.`,
          `The same goes for a pack of ${LAUNCH_PACK.name} while none of its launches is used. After you use one, the pack is not refunded, ${REFUND_EXCEPTIONS}. Unused launches end ${LAUNCH_PACK.validMonths} months after you buy the pack.`,
        ],
      },
      {
        id: "upgrading-a-live-listing",
        number: 4,
        title: "Upgrading a listing that is already live",
        content:
          `When you upgrade a listing that is already live, its paid features start as soon as the payment is confirmed. From that moment the upgrade can't be refunded, ${REFUND_EXCEPTIONS}.`,
      },
      {
        id: "after-a-listing-refund",
        number: 5,
        title: "What happens to your listing after a refund",
        content:
          "A refund ends the plan that the payment bought. It does not delete your listing.",
        bulletPoints: [
          "The listing keeps its page, its votes and its launch week.",
          "The listing keeps any paid plan it has from another payment or had without one. Otherwise it becomes a free listing.",
          `As a free listing it no longer has the verified badge, the Promoted label or the placement before free listings. Its link is nofollow unless the ${SITE_CONFIG.name} badge is active on your site.`,
          "Our team can take down the launch story that came with the plan.",
        ],
      },
    ],
  },
  {
    id: "sponsorship-terms-and-rules",
    title: "Sponsorship Terms & Cancellation Rules",
    description:
      "Slot reservation terms, cancellation windows, technical failure remedies, and accidental charge rules.",
    headerThemeKey: "protocols",
    items: [
      {
        id: "sidebar-sponsorships",
        number: 6,
        title: "Sidebar Sponsorships & Slot Reservations",
        content: `Sidebar sponsorships reserve an exclusive promotional placement visible across ${SITE_CONFIG.name} browsing feeds and detail profiles for a defined period (weekly or monthly). Because booked inventory is withheld from other advertisers, the following rules apply:`,
        bulletPoints: [
          "Cancellations 7+ Days Prior: You may request a 100% full refund if cancellation is requested in writing at least 7 full calendar days before your scheduled campaign start date, allowing our team time to reallocate the inventory.",
          "Cancellations Less Than 7 Days Prior: Cancellations made fewer than 7 days before the start date are non-refundable, as the ad slot has been reserved and other advertisers declined.",
          "Active / Live Campaigns: Once a sponsored placement period begins and the campaign goes live, fees are non-refundable. Promotional value is actively delivered to our developer audience.",
          `Technical Delivery Failure: If ${SITE_CONFIG.name} fails to render an approved sponsorship unit within 24 hours of the scheduled start date due to technical downtime or system error, we will either extend the placement period by equivalent downtime or issue a full refund at the advertiser's discretion.`,
          "Duplicate or Erroneous Charges: In the event of an accidental duplicate transaction or billing error, notify us within 14 days of the charge with your transaction ID for an immediate full refund.",
        ],
      },
      {
        id: "listing-rejection-after-payment",
        number: 7,
        title: "Listing Rejection After Sponsorship Payment",
        content: `If an advertiser purchases a sponsored promotional boost tied to a specific tool or product submission, and that listing is subsequently rejected during editorial review for violating technical standards, malware policies, or Terms of Service, the advertiser is eligible for a full refund of the promotional fee, provided the ad unit never went live.`,
      },
    ],
  },
  {
    id: "integrity-disputes-and-consumer-rights",
    title: "Integrity, Disputes & Consumer Rights",
    description:
      "Zero-tolerance abuse rules, chargeback procedures, refund request workflows, and statutory protections.",
    headerThemeKey: "legal",
    items: [
      {
        id: "fraud-and-policy-violations",
        number: ABUSE_ITEM_NUMBER,
        title: "Fraud, Bot Manipulation & Policy Violations",
        content: `Refund exceptions and satisfaction guarantees do not apply if an account or sponsored listing is suspended or terminated for violating ${SITE_CONFIG.name}'s Terms of Service or community integrity standards:`,
        bulletPoints: [
          "Artificially inflating upvotes, likes, or build counts through bots, click farms, or coordinated voting rings.",
          "Submitting deceptive links, malicious redirects, spyware, or fraudulent software.",
          "Using unauthorized or stolen payment credentials.",
          "Filing bad-faith payment disputes or fraudulent chargebacks.",
          "Where such abuse occurs, listings will be immediately removed, active ad slots revoked, and all refund eligibility permanently forfeited.",
        ],
      },
      {
        id: "chargebacks-and-disputes",
        number: 9,
        title: "Chargebacks & Payment Dispute Resolution",
        content: `Please contact our support team before initiating a bank chargeback or dispute. The ${SITE_CONFIG.name} team is responsive and committed to resolving billing discrepancies quickly and amicably.\n\nInitiating a chargeback without prior communication may result in immediate suspension of active advertising placements and temporary restriction of associated maker accounts pending dispute review. This does not limit any rights you hold under applicable consumer protection legislation.`,
      },
      {
        id: "how-to-request-refund",
        number: 10,
        title: "How to Request a Refund",
        content: `To request a refund under this policy, email ${SITE_CONFIG.supportEmail} with the subject line "Refund Request" and include the following details:`,
        bulletPoints: [
          "The email address of the account that paid.",
          "The plan or placement you bought, and the listing it was for.",
          "Date of purchase and invoice / transaction ID.",
          "The reason for your request.",
          "Our team reviews all refund requests within 5 business days. Approved refunds are credited directly back to the original payment method.",
        ],
      },
      {
        id: "statutory-consumer-rights",
        number: 11,
        title: "Statutory Consumer Rights",
        content: `Nothing in this Refund & Cancellation Policy is intended to exclude, restrict, or modify any non-waivable statutory rights or remedies available under consumer protection legislation in your jurisdiction (such as the Consumer Protection Act in India or applicable EU / UK distance-selling regulations). Where statutory law mandates a refund right, that right prevails to the extent required.`,
      },
      {
        id: "changes-and-inquiries",
        number: 12,
        title: "Policy Updates & Billing Inquiries",
        content: `We may revise this Refund & Cancellation Policy periodically as our plans and sponsorships change. The "Last updated" date at the top of this document indicates the current effective version.\n\nFor billing questions, invoice receipts, or sponsorship inquiries:`,
        bulletPoints: [
          `Email: ${SITE_CONFIG.supportEmail}`,
          `X / Twitter: ${SITE_CONFIG.socials.x}`,
          `Pricing Page: ${SITE_CONFIG.url}/pricing`,
          `Canonical URL: ${SITE_CONFIG.url}/refund`,
        ],
      },
    ],
  },
]

export const ALL_REFUND_ITEMS = REFUND_CATEGORIES.flatMap((cat) => cat.items)
