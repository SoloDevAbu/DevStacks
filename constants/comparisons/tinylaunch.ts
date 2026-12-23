import type { PlatformComparison } from "@/types/comparison"
import { SITE_CONFIG } from "@/constants/site"
import { PAID_WEEK_CHOICE, PLANS, TIER } from "@/constants/plans"
import { MAX_FREE_LAUNCHES_PER_WEEK } from "@/constants/launches"
import { ROUTES } from "@/constants/routes"
import {
  LAUNCHNESTS_ANGLES,
  LAUNCHNESTS_FACTS,
  LAUNCHNESTS_PROFILE,
  PROMOTED_PLACEMENT,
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
  metaDescription: `TinyLaunch has a free queue and a $39 Premium launch that skips it. LaunchNests is free, or ${PREMIUM_PLAN.price} once for permanent dofollow. Compare both.`,
  keywords: [
    "TinyLaunch alternative",
    "alternatives to TinyLaunch",
    "TinyLaunch vs LaunchNests",
    "sites like TinyLaunch",
    "TinyLaunch pricing",
    "where to launch software products",
  ],
  canonicalUrl: `${SITE_CONFIG.url}${ROUTES.TINYLAUNCH_ALTERNATIVE}`,
  factsCheckedOn: "2026-12-22",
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
  heroDescription: `TinyLaunch is a product launch directory with a free Standard Launch queue, where the top three finishers earn a badge and a backlink, and a $39 Premium Launch to skip the queue with a guaranteed backlink. LaunchNests runs weekly launches for software and developer tools with ${PREMIUM_PLAN.price} one-time permanent dofollow.`,
  comparedPlatformProfile: {
    name: "TinyLaunch",
    tagline:
      "Product launch directory with standard queue, featured spots and review services",
    websiteUrl: "https://www.tinylaunch.com",
    primaryAudience:
      "Indie makers, SaaS founders and builders launching new products for early feedback and backlinks.",
    discoveryLifespan:
      "Live on the homepage for multiple days, ranked by votes, with badges for the top three. Past launches stay in an archive.",
    pricingModel:
      "Standard Launch: free, in a queue; the top 3 get a badge and a backlink. Premium Launch $39/launch: skip the queue, guaranteed backlink, regular showcase between 3rd and 4th place. Featured Spots $30/week (top) and $15/week (mid-feed). Feedback & Review Services: $249 private, $399 public review, $550 combo.",
    keyStrengths: [
      "Free Standard Launch enters the standard launch queue with no upfront fee",
      "Top-3 finishers earn a winner badge and a backlink, which is dofollow once they embed the badge with a dofollow link",
      "Premium Launch ($39/launch) skips the queue, guarantees a backlink, and takes turns in a showcase between 3rd and 4th place",
      "Optional paid feedback & review services ($249–$550) and weekly featured spots ($15–$30/week)",
    ],
    keyLimitations: [
      "Free Standard Launch waits in a queue, and the length of the wait is not stated",
      "No backlink is stated for free launches that finish outside the top three",
      `Skipping the queue with a guaranteed backlink costs $39/launch vs ${PREMIUM_PLAN.price} one-time on LaunchNests`,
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
      competitorValue: "Standard launch queue; wait not stated",
      launchNestsValue: LAUNCHNESTS_FACTS.freeQueue,
    },
    {
      key: "window",
      label: "Launch window",
      competitorValue: "Multiple days on the homepage",
      launchNestsValue: LAUNCHNESTS_FACTS.launchFormat,
    },
    {
      key: "freelink",
      label: "Dofollow link (free)",
      competitorValue:
        "Top 3 finishers who embed the TinyLaunch badge with a dofollow link",
      launchNestsValue: LAUNCHNESTS_FACTS.freeLink,
    },
    {
      key: "paidlink",
      label: "Paid launch perks",
      competitorValue:
        "Premium ($39/launch): skip queue, guaranteed backlink, showcase between 3rd and 4th place",
      launchNestsValue: `${PREMIUM_PLAN.name} (${PREMIUM_PLAN.price}): permanent dofollow, pick ${PAID_WEEK_CHOICE}, verified badge, AI-written launch profile`,
    },
    {
      key: "featured",
      label: "Featured / ad spots",
      competitorValue: "Top spot $30/week, mid-feed $15/week",
      launchNestsValue: `Sidebar sponsorships, or ${PROMOTED_PLACEMENT} with either paid plan`,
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
      title: `Standard queue vs $39 vs ${PREMIUM_PLAN.price}`,
      subtitle: "Comparing the free queue and paid skip-the-line tiers",
      competitorAngle:
        "TinyLaunch's Standard Launch is free and enters the standard launch queue; Premium Launch ($39/launch) skips the queue, guarantees a backlink, and shows your product in turn between 3rd and 4th place.",
      launchNestsAngle: `LaunchNests free launches enter the next open week (${MAX_FREE_LAUNCHES_PER_WEEK} free slots/week), and ${PREMIUM_PLAN.name} (${PREMIUM_PLAN.price} one-time) lets you pick ${PAID_WEEK_CHOICE} with a permanent dofollow link.`,
      practicalTakeaway: `For a guaranteed backlink without waiting in a queue, LaunchNests ${PREMIUM_PLAN.name} is ${PREMIUM_PLAN.price} compared with $39 on TinyLaunch.`,
    },
    {
      id: "badge-dofollow",
      title: "Badge dofollow rules on free launches",
      subtitle: "How free listings earn a followed link",
      competitorAngle:
        "TinyLaunch awards a badge and a backlink to its top three finishers, and makes the backlink dofollow when they embed the badge with a dofollow link to TinyLaunch.",
      launchNestsAngle:
        "LaunchNests free listings are nofollow by default and switch to dofollow while the LaunchNests badge stays active on your site (checked regularly).",
      practicalTakeaway:
        "Both ask for a badge on your site. On TinyLaunch you also need a top-three finish; on LaunchNests votes don't affect the link.",
    },
    {
      id: "tech-stack",
      title: "Product directory vs tech-stack discovery",
      subtitle: "Long-tail discovery after launch day",
      competitorAngle:
        "TinyLaunch focuses on launch cohorts, featured spots ($15–$30/week), and optional paid review packages ($249–$550).",
      launchNestsAngle: LAUNCHNESTS_ANGLES.techStack,
      practicalTakeaway:
        "LaunchNests connects your product to the developer tools it uses and publishes every listing in /llms.txt, as Markdown and through an MCP server.",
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
      badge: "Developers",
      badgeVariant: "new",
      recommendedFor: "Developer tools, APIs and SaaS products",
      explanation: `LaunchNests costs ${PREMIUM_PLAN.price} one-time for a permanent dofollow link and connects products to their tech stack.`,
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
        "Both have free launch options, and the queues don't conflict.",
      bulletPoints: [
        "Submit a free Standard Launch on TinyLaunch and aim for the top three",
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
          "Submit a free Standard Launch on TinyLaunch. If you finish in the top three, embed its badge.",
        outcome:
          "A place in the queue and a chance at a top-three badge and backlink.",
      },
      {
        stepNumber: 2,
        title: "Launch on LaunchNests",
        timing: "Next open week",
        action: `Submit on LaunchNests (free in the next open week or ${PREMIUM_PLAN.price} Premium to choose ${PAID_WEEK_CHOICE}) and tag the developer tools in your stack.`,
        outcome:
          "Weekly launch cohort plus permanent category, tech-stack and Markdown pages.",
      },
    ],
    summary: `TinyLaunch for queue launches, featured spots and paid reviews; LaunchNests for a ${PREMIUM_PLAN.price} permanent dofollow link and tech-stack links.`,
  },
  faqs: [
    {
      question: "Is TinyLaunch free?",
      answer:
        "Yes. TinyLaunch's Standard Launch is free and enters the standard launch queue. Top-3 finishers receive a badge and a backlink, which becomes dofollow when they embed the badge with a dofollow link. TinyLaunch doesn't state how long the free queue is.",
    },
    {
      question: "How much does TinyLaunch Premium cost?",
      answer:
        "TinyLaunch Premium Launch costs $39 per launch to skip the queue, get a guaranteed backlink, and appear in turn between 3rd and 4th place. Featured spots are $30/week (top) or $15/week (mid-feed), and feedback & review services run $249–$550.",
    },
    {
      question: "How is LaunchNests different from TinyLaunch?",
      answer: `Both offer free launches. On TinyLaunch a free dofollow link needs a top-three finish plus its badge; on LaunchNests it only needs the badge. LaunchNests Premium is ${PREMIUM_PLAN.price} one-time (${PREMIUM_PLUS_PLAN.price} for Premium+) instead of $39, links products to the developer tools they are built with, and publishes every listing in /llms.txt, as Markdown and through an MCP server.`,
    },
  ],
}
