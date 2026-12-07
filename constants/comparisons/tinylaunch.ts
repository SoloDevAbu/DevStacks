import type { PlatformComparison } from "@/types/comparison"
import { SITE_CONFIG } from "@/constants/site"
import { PLANS, TIER } from "@/constants/plans"
import { MAX_FREE_LAUNCHES_PER_WEEK } from "@/constants/launches"
import { ROUTES } from "@/constants/routes"
import {
  LAUNCHNESTS_ANGLES,
  LAUNCHNESTS_FACTS,
  LAUNCHNESTS_PROFILE,
} from "@/constants/comparisons/launchnests"

const PREMIUM_PLAN = PLANS[TIER.PREMIUM]
const PREMIUM_PLUS_PLAN = PLANS[TIER.PREMIUM_PLUS]

export const TINYLAUNCH_COMPARISON: PlatformComparison = {
  slug: "tinylaunch",
  directorySlug: "tinylaunch",
  routePath: ROUTES.TINYLAUNCH_ALTERNATIVE,
  targetKeyword: "TinyLaunch alternative",
  name: "TinyLaunch Alternative",
  comparedPlatformName: "TinyLaunch",
  metaTitle: "TinyLaunch Alternative: LaunchNests vs TinyLaunch",
  metaDescription:
    "TinyLaunch offers a free standard queue and $39 Premium launches to skip the line; LaunchNests charges $15 one-time for permanent dofollow. Compare both.",
  keywords: [
    "TinyLaunch alternative",
    "alternatives to TinyLaunch",
    "TinyLaunch vs LaunchNests",
    "sites like TinyLaunch",
    "TinyLaunch pricing",
    "where to launch software products",
  ],
  canonicalUrl: `${SITE_CONFIG.url}${ROUTES.TINYLAUNCH_ALTERNATIVE}`,
  factsCheckedOn: "2026-12-07",
  sources: [
    { label: "TinyLaunch: Home", url: "https://www.tinylaunch.com" },
    { label: "TinyLaunch: Pricing", url: "https://www.tinylaunch.com/pricing" },
    {
      label: "LaunchNests: TinyLaunch directory check",
      url: `${SITE_CONFIG.url}${ROUTES.DIRECTORY("tinylaunch")}`,
    },
  ],
  heroBadge: "Comparison guide",
  heroTitle:
    "TinyLaunch Alternative for Developer Tools, SaaS and AI Products",
  heroDescription: `TinyLaunch is a product launch directory with a free Standard Launch queue (where top-3 finishers and badge embeds earn dofollow backlinks) and a $39 Premium Launch to skip the queue with a guaranteed backlink. LaunchNests runs weekly launches for software and developer tools with ${PREMIUM_PLAN.price} one-time permanent dofollow.`,
  comparedPlatformProfile: {
    name: "TinyLaunch",
    tagline:
      "Product launch directory with standard queue, featured spots and review services",
    websiteUrl: "https://www.tinylaunch.com",
    primaryAudience:
      "Indie makers, SaaS founders and builders launching new products for early feedback and backlinks.",
    discoveryLifespan:
      "Launch queue cohorts ranked by votes, plus top-3 badges, featured spots, and permanent product pages.",
    pricingModel:
      "Standard Launch (Free, standard queue; badge & high-authority backlink for top 3, plus badge embed dofollow rule). Premium Launch $39/launch (skip queue, guaranteed backlink, random showcase between 3rd & 4th place). Featured Spots $30/week (top) and $15/week (mid-feed). Feedback & Review Services: $249 private, $399 public review, $550 combo.",
    keyStrengths: [
      "Free Standard Launch enters the standard launch queue with no upfront fee",
      "Top-3 finishers earn a winner badge and high-authority backlink, and embedding the TinyLaunch dofollow badge unlocks a dofollow link",
      "Premium Launch ($39/launch) skips the queue, guarantees a backlink, and includes random showcase rotation between 3rd and 4th place",
      "Optional paid feedback & review services ($249–$550) and weekly featured spots ($15–$30/week)",
    ],
    keyLimitations: [
      "Free Standard Launch waits in the standard launch queue",
      "Skipping the queue with a guaranteed backlink costs $39/launch vs $15 one-time on LaunchNests",
      "General launch catalog without developer tech-stack cross-linking",
    ],
  },
  launchNestsProfile: LAUNCHNESTS_PROFILE,
  quickComparisonDimensions: [
    {
      key: "cost",
      label: "Cost to launch",
      competitorValue: "Free Standard Launch, or $39/launch Premium Launch",
      launchNestsValue: LAUNCHNESTS_FACTS.cost,
    },
    {
      key: "queue",
      label: "Free launch timing",
      competitorValue: "Standard launch queue",
      launchNestsValue: LAUNCHNESTS_FACTS.freeQueue,
    },
    {
      key: "freelink",
      label: "Dofollow link (free)",
      competitorValue:
        "Top 3 finishers, or when you embed the TinyLaunch badge with a dofollow link",
      launchNestsValue: LAUNCHNESTS_FACTS.freeLink,
    },
    {
      key: "paidlink",
      label: "Paid launch perks",
      competitorValue:
        "Premium ($39/launch): skip queue, guaranteed backlink, random showcase between 3rd & 4th place",
      launchNestsValue: `${PREMIUM_PLAN.name} (${PREMIUM_PLAN.price}): permanent dofollow, pick any week, verified badge, AI-written launch profile`,
    },
    {
      key: "featured",
      label: "Featured / ad spots",
      competitorValue: "Top spot $30/week, mid-feed $15/week",
      launchNestsValue: "Sidebar sponsorships & Premium+ ($19 one-time top sticky)",
    },
    {
      key: "reviews",
      label: "Feedback & review services",
      competitorValue: "$249 private, $399 public review, $550 combo",
      launchNestsValue: "Community comments & AI-written launch profile on Premium",
    },
    {
      key: "focus",
      label: "What it lists",
      competitorValue: "General startups, SaaS and digital products",
      launchNestsValue: LAUNCHNESTS_FACTS.focus,
    },
    {
      key: "techstack",
      label: "Tech-stack links",
      competitorValue: "Not part of the listing format",
      launchNestsValue: LAUNCHNESTS_FACTS.techStack,
    },
  ],
  deepDives: [
    {
      id: "queue-and-pricing",
      title: "Standard queue vs $39 vs $15",
      subtitle: "Comparing the free queue and paid skip-the-line tiers",
      competitorAngle:
        "TinyLaunch's Standard Launch is free and enters the standard launch queue; Premium Launch ($39/launch) skips the queue, guarantees a backlink, and places your product in a random showcase between 3rd and 4th place.",
      launchNestsAngle: `LaunchNests free launches enter the next open week (${MAX_FREE_LAUNCHES_PER_WEEK} free slots/week), and ${PREMIUM_PLAN.name} (${PREMIUM_PLAN.price} one-time) lets you pick any upcoming Monday launch week with a permanent dofollow link.`,
      practicalTakeaway:
        "For a guaranteed backlink without waiting in a queue, LaunchNests Premium is $15 compared with $39 on TinyLaunch.",
    },
    {
      id: "badge-dofollow",
      title: "Badge dofollow rules on free launches",
      subtitle: "How free listings earn a followed link",
      competitorAngle:
        "TinyLaunch awards a badge and high-authority backlink to top-3 finishers and unlocks dofollow when you embed the TinyLaunch badge with a dofollow link.",
      launchNestsAngle:
        "LaunchNests free listings are nofollow by default and switch to dofollow while the LaunchNests badge stays active on your site (checked regularly).",
      practicalTakeaway:
        "Both sites verify a live badge on your site before giving a free listing a followed link.",
    },
    {
      id: "tech-stack",
      title: "Product directory vs tech-stack discovery",
      subtitle: "Long-tail discovery after launch day",
      competitorAngle:
        "TinyLaunch focuses on launch cohorts, featured spots ($15–$30/week), and optional paid review packages ($249–$550).",
      launchNestsAngle: LAUNCHNESTS_ANGLES.techStack,
      practicalTakeaway:
        "LaunchNests connects your product to the developer tools it uses and exposes every listing via /llms.txt, Markdown twins, and MCP.",
    },
  ],
  scenarios: [
    {
      id: "choose-tinylaunch",
      title: "When TinyLaunch is the better choice",
      badge: "Featured & reviews",
      badgeVariant: "hot",
      recommendedFor:
        "Products wanting TinyLaunch's showcase placement or paid review services",
      explanation:
        "TinyLaunch offers weekly featured spots ($15–$30/week) and dedicated product review packages ($249–$550).",
      bulletPoints: [
        "You want a free queue launch with a shot at a top-3 winner backlink",
        "You want weekly featured spot ads ($30/week top, $15/week mid-feed)",
        "You want a dedicated paid product review ($249–$550)",
      ],
    },
    {
      id: "choose-launchnests",
      title: "When LaunchNests is the better choice",
      badge: "Dev tools & $15",
      badgeVariant: "new",
      recommendedFor: "Developer tools, APIs and SaaS products",
      explanation:
        "LaunchNests costs $15 one-time for permanent dofollow and connects products to their tech stack.",
      bulletPoints: [
        `You want a guaranteed permanent dofollow link for ${PREMIUM_PLAN.price} instead of $39`,
        "Your product is a dev tool, API or SaaS with a declared tech stack",
        "You want AI-agent discovery via /llms.txt, Markdown twins, MCP and CLI",
      ],
    },
    {
      id: "choose-both",
      title: "Use both",
      badge: "Both",
      badgeVariant: "neutral",
      recommendedFor: "Makers maximizing launch backlinks",
      explanation:
        "Both have free launch options and reward embedding their badge with a dofollow link.",
      bulletPoints: [
        "Submit a free Standard Launch on TinyLaunch and add the badge",
        "Launch in an upcoming week on LaunchNests and connect your tech stack",
      ],
    },
  ],
  canYouUseBoth: {
    heading: "Using TinyLaunch and LaunchNests together",
    subheading: "Two free launches, one launch checklist",
    description:
      "You do not need to pick only one launch site. Submit to both to collect early links and visibility:",
    strategySteps: [
      {
        stepNumber: 1,
        title: "Enter TinyLaunch's Standard queue",
        timing: "Early",
        action:
          "Submit a free Standard Launch on TinyLaunch and embed the TinyLaunch badge on your site.",
        outcome:
          "Enters the launch queue and qualifies for a badge-based dofollow link.",
      },
      {
        stepNumber: 2,
        title: "Launch on LaunchNests",
        timing: "Next open week",
        action: `Submit on LaunchNests (free in the next open week or ${PREMIUM_PLAN.price} Premium to choose any week) and tag the developer tools in your stack.`,
        outcome:
          "Weekly launch cohort plus permanent category, tech-stack and Markdown pages.",
      },
    ],
    summary:
      "TinyLaunch for queue launches and featured/review options; LaunchNests for $15 permanent dofollow and tech-stack links.",
  },
  faqs: [
    {
      question: "Is TinyLaunch free?",
      answer:
        "Yes. TinyLaunch's Standard Launch is free and enters the standard launch queue. Top-3 finishers receive a badge and high-authority backlink, and embedding the TinyLaunch badge with a dofollow link also unlocks a dofollow backlink.",
    },
    {
      question: "How much does TinyLaunch Premium cost?",
      answer:
        "TinyLaunch Premium Launch costs $39 per launch to skip the queue, get a guaranteed backlink, and appear in the random showcase between 3rd and 4th place. Featured spots are $30/week (top) or $15/week (mid-feed), and feedback & review services run $249–$550.",
    },
    {
      question: "How is LaunchNests different from TinyLaunch?",
      answer: `Both offer free launches with badge-based dofollow links. LaunchNests Premium is ${PREMIUM_PLAN.price} one-time (${PREMIUM_PLUS_PLAN.price} for Premium+) instead of $39, links products to the developer tools they are built with, and exposes every listing via /llms.txt, Markdown twins and an MCP server.`,
    },
  ],
}
