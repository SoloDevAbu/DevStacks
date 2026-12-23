import type { PlatformComparison } from "@/types/comparison"
import { SITE_CONFIG } from "@/constants/site"
import { PAID_WEEK_CHOICE, PLANS, TIER } from "@/constants/plans"
import { MAX_FREE_LAUNCHES_PER_WEEK } from "@/constants/launches"
import { ROUTES } from "@/constants/routes"
import {
  LAUNCHNESTS_FACTS,
  LAUNCHNESTS_PROFILE,
} from "@/constants/comparisons/launchnests"

const PREMIUM_PLAN = PLANS[TIER.PREMIUM]
const PREMIUM_PLUS_PLAN = PLANS[TIER.PREMIUM_PLUS]

export const FAZIER_COMPARISON: PlatformComparison = {
  slug: "fazier",
  routePath: ROUTES.FAZIER_ALTERNATIVE,
  targetKeyword: "Fazier alternative",
  name: "Fazier Alternative",
  comparedPlatformName: "Fazier",
  metaTitle: "Fazier Alternative: LaunchNests vs Fazier",
  metaDescription: `Fazier lists free launches within 30 days and requires a backlink. LaunchNests launches weekly, with permanent dofollow from ${PREMIUM_PLAN.price}. Compare both.`,
  keywords: [
    "Fazier alternative",
    "alternatives to Fazier",
    "sites like Fazier",
    "Fazier vs LaunchNests",
    "Fazier pricing",
    "where to launch software products",
  ],
  canonicalUrl: `${SITE_CONFIG.url}${ROUTES.FAZIER_ALTERNATIVE}`,
  factsCheckedOn: "2026-12-22",
  sources: [
    { label: "Fazier: Submit", url: "https://fazier.com/submit" },
    { label: "Fazier: Advertise", url: "https://fazier.com/advertise" },
    {
      label: "LaunchNests: Fazier directory check",
      url: `${SITE_CONFIG.url}${ROUTES.DIRECTORY("fazier")}`,
    },
  ],
  heroBadge: "Comparison guide",
  heroTitle: "Fazier Alternative for Developer Tools, SaaS and AI Products",
  heroDescription: `Fazier is a daily launch site for products and tools. Its free launch is reviewed and listed within 30 days and needs a backlink to Fazier. Paid plans are one-time. LaunchNests is a weekly launch site for software, with a free launch in the next open week and a ${PREMIUM_PLAN.price} one-time plan for a permanent dofollow link. The differences are wait time, link rules and price.`,
  comparedPlatformProfile: {
    name: "Fazier",
    tagline: "Daily launch site for products and tools",
    websiteUrl: "https://fazier.com",
    primaryAudience:
      "People looking for new startups and tools. Fazier describes its visitors as founders and marketers.",
    discoveryLifespan:
      "One launch day, with daily, weekly and monthly leaderboards; paid listings are permanent. Super is pinned on the front page for 15 days.",
    pricingModel:
      "Free launch (reviewed and listed within 30 days, backlink to Fazier required). Paid one-time plans: Lite $29, Premium $49, Super $99, shown as discounts from $39, $69 and $139.",
    keyStrengths: [
      "Daily format, so there's always a launch day open",
      "Free option if you can wait",
      "Super ($99) is pinned at the top of the homepage for 15 days, and Premium ($49) is promoted across the site for 15 days",
    ],
    keyLimitations: [
      "Free launches can wait up to 30 days",
      "Free launches need a backlink to Fazier, and appear on the homepage only if selected",
      "A guaranteed permanent dofollow link starts at $49",
    ],
  },
  launchNestsProfile: LAUNCHNESTS_PROFILE,
  quickComparisonDimensions: [
    {
      key: "format",
      label: "Launch format",
      competitorValue: "Daily launches",
      launchNestsValue:
        "Weekly launches (one week on the homepage, then permanent listing)",
    },
    {
      key: "queue",
      label: "Free launch timing",
      competitorValue: "Reviewed and listed within 30 days",
      launchNestsValue: LAUNCHNESTS_FACTS.freeQueue,
    },
    {
      key: "freerequirement",
      label: "Free launch requirement",
      competitorValue: "Backlink to Fazier on your homepage or footer",
      launchNestsValue:
        "None. Dofollow only while the LaunchNests badge is on your site",
    },
    {
      key: "paidplans",
      label: "Paid plans",
      competitorValue: "Lite $29, Premium $49, Super $99 (one-time)",
      launchNestsValue: `${PREMIUM_PLAN.name} ${PREMIUM_PLAN.price}, ${PREMIUM_PLUS_PLAN.name} ${PREMIUM_PLUS_PLAN.price} (one-time)`,
    },
    {
      key: "paidlink",
      label: "Permanent dofollow",
      competitorValue: "Premium ($49)",
      launchNestsValue: `${PREMIUM_PLAN.name} (${PREMIUM_PLAN.price}) and ${PREMIUM_PLUS_PLAN.name} (${PREMIUM_PLUS_PLAN.price})`,
    },
    {
      key: "measuredlink",
      label: "Measured link (sample listing, Nov 28, 2026)",
      competitorValue: 'Dofollow (rel="noreferrer")',
      launchNestsValue: `Checked the same way, see our link check report (${ROUTES.DIRECTORIES_LINK_CHECK_REPORT})`,
    },
    {
      key: "focus",
      label: "What it lists",
      competitorValue: "Products and tools",
      launchNestsValue: LAUNCHNESTS_FACTS.focus,
    },
    {
      key: "audience",
      label: "Audience",
      competitorValue:
        "11,000+ products launched and 2,500+ newsletter subscribers (self-reported)",
      launchNestsValue: LAUNCHNESTS_FACTS.audience,
    },
  ],
  deepDives: [
    {
      id: "wait-time",
      title: "How long you wait",
      subtitle: "30-day review window vs next open week",
      competitorAngle:
        "On Fazier a free launch is reviewed and listed within 30 days. Paid plans can publish right away or be scheduled.",
      launchNestsAngle: `On LaunchNests a free launch goes into the next week with free slots (${MAX_FREE_LAUNCHES_PER_WEEK} free slots a week), and ${PREMIUM_PLAN.name} (${PREMIUM_PLAN.price}) lets you pick ${PAID_WEEK_CHOICE}.`,
      practicalTakeaway:
        "If your launch date matters, for example lining it up with Show HN or your own announcement, a fixed week helps.",
    },
    {
      id: "free-link",
      title: "What you give for the free link",
      subtitle: "Backlink to Fazier vs badge-based dofollow",
      competitorAngle: "Fazier asks for a backlink to Fazier on the free plan.",
      launchNestsAngle:
        "LaunchNests gives free listings a dofollow link while our badge is on your site, and nofollow if you remove it.",
      practicalTakeaway:
        "Both ask for something on your site, so pick the one you're happy to show.",
    },
    {
      id: "paid-dofollow",
      title: "What a permanent dofollow costs",
      subtitle: `$49 vs ${PREMIUM_PLAN.price} one-time`,
      competitorAngle:
        "On Fazier's stated pricing, a permanent dofollow link is on the $49 Premium plan (Lite is $29 and gives a backlink to the top 3 daily products).",
      launchNestsAngle: `On LaunchNests, a permanent dofollow link is on the ${PREMIUM_PLAN.price} ${PREMIUM_PLAN.name} plan (and ${PREMIUM_PLUS_PLAN.price} ${PREMIUM_PLUS_PLAN.name}).`,
      practicalTakeaway: `Don't take either claim on faith: open a live listing, inspect the product link and check its rel attribute (see ${ROUTES.GLOSSARY_TERM("dofollow-link")} and ${ROUTES.DIRECTORIES_LINK_CHECK_REPORT}).`,
    },
  ],
  scenarios: [
    {
      id: "choose-fazier",
      title: "Pick Fazier",
      badge: "Daily launch",
      badgeVariant: "hot",
      recommendedFor: "Products aiming for a daily leaderboard and a top-3 day",
      explanation:
        "Pick Fazier if you want a daily-ranking launch and the chance to win a top-3 day.",
      bulletPoints: [
        "You want a daily launch format where there is always a launch day open",
        "You can wait up to 30 days for a free listing and are happy to add a backlink to Fazier",
        "You want the chance to win a top-3 daily spot or pay for pinned front-page placement",
      ],
    },
    {
      id: "choose-launchnests",
      title: "Pick LaunchNests",
      badge: "Developers",
      badgeVariant: "new",
      recommendedFor: "Dev tools, APIs, SaaS and AI products",
      explanation:
        `Pick LaunchNests if you're shipping a dev tool, API, SaaS or AI product and want a permanent dofollow link and a launch week you choose for ${PREMIUM_PLAN.price} with ${PREMIUM_PLAN.name}.`,
      bulletPoints: [
        "You want a free launch in the next open week with no backlink required to list",
        `You want a permanent dofollow link and your pick of launch week for ${PREMIUM_PLAN.price} one-time`,
        "You want your product linked from the pages of the tools it is built with and readable via /llms.txt, Markdown, MCP and CLI",
      ],
    },
    {
      id: "choose-both",
      title: "Do both",
      badge: "Both",
      badgeVariant: "neutral",
      recommendedFor: "Most software launches",
      explanation: `Most founders launch on several sites. See ${ROUTES.GUIDE_LAUNCH_DEVTOOLS} for how to sequence them.`,
      bulletPoints: [
        "Submit to Fazier early for its 30-day free review window",
        "List on LaunchNests in the next open week or pick a launch week with Premium",
      ],
    },
  ],
  canYouUseBoth: {
    heading: "Using Fazier and LaunchNests together",
    subheading: "Launch across both sites",
    description:
      "Most founders launch on several sites. Because Fazier lists free launches within 30 days and LaunchNests runs weekly launches, you can submit to both without overlap:",
    strategySteps: [
      {
        stepNumber: 1,
        title: "Submit to Fazier",
        timing: "Early",
        action:
          "Submit on Fazier's free plan (reviewed and listed within 30 days, with a backlink to Fazier) or pick a paid tier.",
        outcome: "Your product enters Fazier's daily launch queue.",
      },
      {
        stepNumber: 2,
        title: "Launch on LaunchNests",
        timing: "Next open week",
        action: `Submit to LaunchNests in the next open week (or choose ${PAID_WEEK_CHOICE} with ${PREMIUM_PLAN.name}), list the tools your product is built with, and add the badge for a dofollow link on the free plan.`,
        outcome:
          "A scheduled weekly launch and permanent category and tech-stack pages.",
      },
    ],
    summary:
      `Fazier for a daily-ranking launch; LaunchNests for a fixed launch week, tech-stack links and a permanent dofollow link for ${PREMIUM_PLAN.price} with ${PREMIUM_PLAN.name}.`,
  },
  faqs: [
    {
      question: "Is Fazier free?",
      answer:
        "Yes. Fazier's submit page says free launches are reviewed and listed within 30 days, and need a backlink to Fazier.",
    },
    {
      question: "Does Fazier give dofollow links?",
      answer:
        "On Premium ($49) and Super ($99), yes: Fazier states a permanent dofollow link. Lite ($29) gives a backlink only to the top three products of the day. No link is stated for the free plan. The sample listing we checked on November 28, 2026 linked without nofollow, but we don't know that listing's plan.",
    },
    {
      question: "Is LaunchNests a subscription?",
      answer: `No. Free, ${PREMIUM_PLAN.price} or ${PREMIUM_PLUS_PLAN.price}, all one-time.`,
    },
  ],
}
