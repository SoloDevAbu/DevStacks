import type { PlatformProfile } from "@/types/comparison"
import { SITE_CONFIG } from "@/constants/site"
import { PAID_WEEK_CHOICE, PLANS, TIER } from "@/constants/plans"
import { MAX_FREE_LAUNCHES_PER_WEEK } from "@/constants/launches"
import { PAID_PLACEMENT_DAYS } from "@/constants/placement"

export const PREMIUM_PRICE = PLANS[TIER.PREMIUM].price
export const PREMIUM_PLUS_PRICE = PLANS[TIER.PREMIUM_PLUS].price

const PLACEMENT_SCOPE = `on the homepage in launch week and on the Tools, Products and category pages for ${PAID_PLACEMENT_DAYS} days from launch or upgrade`

export const PROMOTED_PLACEMENT = `promoted placement ${PLACEMENT_SCOPE}`

// The LaunchNests side of every comparison. Kept in one place so each page states the same,
// current terms; change them here when plans or rules change.
export const LAUNCHNESTS_FACTS = {
  cost: `Free, or ${PREMIUM_PRICE} / ${PREMIUM_PLUS_PRICE} one-time`,
  freeQueue: `Next open launch week (${MAX_FREE_LAUNCHES_PER_WEEK} free slots a week)`,
  paidScheduling: `Choose ${PAID_WEEK_CHOICE} with Premium (${PREMIUM_PRICE})`,
  retention: "Listing stays live after approval; no upvote minimum",
  linkPolicy: "Dofollow on every approved listing, free or paid; no badge needed",
  launchFormat:
    "Weekly launch on the homepage, then permanent category and stack pages",
  techStack: "Products link to the tools they are built with, and back",
  aiAccess: "/llms.txt, Markdown copy of every page, MCP server and CLI",
  paidPlacement: `Premium (${PREMIUM_PRICE}) and Premium+ (${PREMIUM_PLUS_PRICE}): shown first with a Promoted label ${PLACEMENT_SCOPE}, Premium+ before Premium`,
  subscription: "None: paid plans are one-time",
  audience: "Small and new (launched 2026); no traffic figures published yet",
  focus: "Software: developer tools, APIs, SaaS and AI products",
} as const

export const LAUNCHNESTS_PROFILE: PlatformProfile = {
  name: SITE_CONFIG.name,
  tagline: SITE_CONFIG.tagline,
  websiteUrl: SITE_CONFIG.url,
  primaryAudience:
    "Developers, technical founders and people building or buying dev tools, APIs and SaaS.",
  discoveryLifespan:
    "A product launches for one week on the homepage, then stays listed on its category, tech-stack and maker pages.",
  pricingModel: `Free launch in the next open week (${MAX_FREE_LAUNCHES_PER_WEEK} free slots a week). Premium ${PREMIUM_PRICE} or Premium+ ${PREMIUM_PLUS_PRICE}, both one-time, to pick ${PAID_WEEK_CHOICE}.`,
  keyStrengths: [
    "Products link to the developer tools they are built with, and each tool page lists the products using it",
    "No upvote minimum: an approved listing stays live",
    "Every approved listing gets the same dofollow link, free or paid, with no badge needed",
    "One-time pricing, no subscription",
    "Every listing is readable by AI tools through /llms.txt, Markdown copies of each page, an MCP server and a CLI",
  ],
  keyLimitations: [
    "Launched in 2026, so the audience is much smaller than established launch sites, and we don't publish traffic figures yet",
    "No newsletter",
    "Software products only; services, agencies and non-tech products are out of scope",
  ],
}

export const LAUNCHNESTS_ANGLES = {
  techStack:
    "When you submit a product to LaunchNests you list the tools it is built with (for example Next.js, Supabase or Stripe). Your product page links to each tool, and each tool page lists the products built with it, so people researching a tool can find your product.",
  aiAccess:
    "Every LaunchNests listing is also published as plain Markdown, indexed in /llms.txt, and available through an MCP server and a CLI. AI assistants and coding agents can read a listing without parsing the HTML page. Whether a given assistant actually uses these is up to that assistant.",
  retention:
    "On LaunchNests there is no vote threshold. Once a listing is approved it stays live, whatever happens during its launch week. Community votes decide the weekly winners, not whether you stay listed.",
} as const
