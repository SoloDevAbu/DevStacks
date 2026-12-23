import type { PlatformComparison } from "@/types/comparison"
import { PAID_WEEK_CHOICE } from "@/constants/plans"
import { SITE_CONFIG } from "@/constants/site"
import { MAX_FREE_LAUNCHES_PER_WEEK } from "@/constants/launches"
import { ROUTES } from "@/constants/routes"
import {
  LAUNCHNESTS_ANGLES,
  LAUNCHNESTS_FACTS,
  LAUNCHNESTS_PROFILE,
  PREMIUM_PLUS_PRICE,
  PREMIUM_PRICE,
  PROMOTED_PLACEMENT,
} from "@/constants/comparisons/launchnests"

const SMOL_LAUNCH_URL = "https://smollaunch.com"

// Smol Launch's own pages disagree, so every section repeats what each page says.
const FREE_BADGE_RULE =
  "Its pages differ on the badge: the pricing page says a free launch needs it, while the home page and launch guide also describe 50 plain free spots a week without it. The guide says those links are nofollow."

export const SMOL_LAUNCH_COMPARISON: PlatformComparison = {
  slug: "smollaunch",
  directorySlug: "smol-launch",
  routePath: ROUTES.SMOLLAUNCH_ALTERNATIVE,
  targetKeyword: "Smol Launch alternative",
  name: "Smol Launch Alternative",
  comparedPlatformName: "Smol Launch",
  metaTitle: "Smol Launch Alternative: LaunchNests vs Smol Launch",
  metaDescription: `Smol Launch's next free week was May 17, 2027 when we checked; Premium is $19. LaunchNests is free, or ${PREMIUM_PRICE} once for permanent dofollow.`,
  keywords: [
    "Smol Launch alternative",
    "smollaunch alternative",
    "alternatives to Smol Launch",
    "Smol Launch vs LaunchNests",
    "sites like Smol Launch",
    "Smol Launch pricing",
    "weekly product launch sites",
  ],
  canonicalUrl: `${SITE_CONFIG.url}${ROUTES.SMOLLAUNCH_ALTERNATIVE}`,
  factsCheckedOn: "2026-12-22",
  sources: [
    { label: "Smol Launch: Home", url: SMOL_LAUNCH_URL },
    { label: "Smol Launch: Pricing", url: `${SMOL_LAUNCH_URL}/pricing` },
    {
      label: "Smol Launch: How it works",
      url: `${SMOL_LAUNCH_URL}/how-it-works`,
    },
    {
      label: "Smol Launch: Launch guide",
      url: `${SMOL_LAUNCH_URL}/guides/launching-on-smol-launch`,
    },
    {
      label: "Smol Launch: Ranking methodology",
      url: `${SMOL_LAUNCH_URL}/methodology`,
    },
    {
      label: "LaunchNests: Smol Launch directory check",
      url: `${SITE_CONFIG.url}${ROUTES.DIRECTORY("smol-launch")}`,
    },
  ],
  heroBadge: "Comparison guide",
  heroTitle:
    "Smol Launch Alternative for Developer Tools, SaaS and AI Products",
  heroDescription: `Smol Launch is a weekly launch board for indie makers. A free launch needs votes for five other launches. ${FREE_BADGE_RULE} On December 22, 2026 the pricing page showed May 17, 2027 as the next free week. Premium is $19 per launch for any open week. LaunchNests runs weekly launches for software, free in the next open week or ${PREMIUM_PRICE} once for a permanent dofollow link.`,
  comparedPlatformProfile: {
    name: "Smol Launch",
    tagline: "Weekly product launches for indie makers",
    websiteUrl: SMOL_LAUNCH_URL,
    primaryAudience:
      "Indie makers launching any kind of product, from SaaS and AI tools to health, education and social apps.",
    discoveryLifespan:
      "A launch runs from Monday 9:00 AM Pacific Time to the next Monday, then keeps a permanent page in the archive.",
    pricingModel: `Free for a product's first launch, with votes for five other launches. ${FREE_BADGE_RULE} Premium $19 per launch: any open week, no badge or votes. Premium+ $49: adds a one-week Featured Spot, a newsletter feature and priority review. Maker Pass $99/year: every launch as Premium. Launch Everywhere from $99: directory submissions done for you.`,
    keyStrengths: [
      "A paid launch never changes the ranking: free and paid launches compete on one public Rank score",
      "Premium is $19 with no badge and no waiting, in any open week",
      "Winners are featured in a Monday newsletter, and the top three get badges",
      "Launch pages are readable by AI tools through llms.txt, Markdown pages and an MCP server",
      "Extra paid services in one place: directory submissions, press distribution and ads",
    ],
    keyLimitations: [
      "The free queue is long: 1,000 launches were ahead and the next free week was May 17, 2027 on December 22, 2026",
      "A free dofollow link lasts only while the Smol Launch badge stays verified on your site",
      "Free covers a product's first launch only; a relaunch needs a paid plan",
      "Paid launches are priced per launch, or $99 a year with the Maker Pass",
    ],
  },
  launchNestsProfile: LAUNCHNESTS_PROFILE,
  quickComparisonDimensions: [
    {
      key: "cost",
      label: "Cost to launch",
      competitorValue: "Free first launch, or $19 / $49 per launch",
      launchNestsValue: LAUNCHNESTS_FACTS.cost,
    },
    {
      key: "queue",
      label: "Free launch timing",
      competitorValue:
        "Next free week was May 17, 2027 (1,000 launches ahead) on December 22, 2026",
      launchNestsValue: LAUNCHNESTS_FACTS.freeQueue,
    },
    {
      key: "requirements",
      label: "What a free launch needs",
      competitorValue:
        "Votes for 5 other launches. Badge: required on the pricing page; the home page and launch guide also describe 50 plain free spots a week without it (nofollow, per the guide)",
      launchNestsValue:
        "Nothing extra; the badge is optional and makes the link dofollow",
    },
    {
      key: "paidweek",
      label: "Choosing your week",
      competitorValue: "Any open week with Premium ($19)",
      launchNestsValue: LAUNCHNESTS_FACTS.paidScheduling,
    },
    {
      key: "window",
      label: "Launch window",
      competitorValue: "One week, Monday 9:00 AM Pacific Time to next Monday",
      launchNestsValue: LAUNCHNESTS_FACTS.launchFormat,
    },
    {
      key: "freelink",
      label: "Link on a free launch",
      competitorValue: "Dofollow while the badge stays verified, else nofollow",
      launchNestsValue: LAUNCHNESTS_FACTS.freeLink,
    },
    {
      key: "paidlink",
      label: "Link on a paid launch",
      competitorValue:
        "A lasting “verified listing” with no badge; the pricing page doesn't say dofollow",
      launchNestsValue: LAUNCHNESTS_FACTS.paidLink,
    },
    {
      key: "promotion",
      label: "Paid placement",
      competitorValue:
        "Featured Spot $29/week, or one week included in Premium+ ($49)",
      launchNestsValue: `Either paid plan: ${PROMOTED_PLACEMENT}`,
    },
    {
      key: "focus",
      label: "What it lists",
      competitorValue: "Indie products in any category",
      launchNestsValue: LAUNCHNESTS_FACTS.focus,
    },
    {
      key: "ai",
      label: "Readable by AI tools",
      competitorValue: "llms.txt, Markdown pages, MCP server and public API",
      launchNestsValue: LAUNCHNESTS_FACTS.aiAccess,
    },
  ],
  deepDives: [
    {
      id: "free-queue",
      title: "The free queue is the biggest difference",
      subtitle: "How long a free launch waits on each site",
      competitorAngle: `Smol Launch showed 1,000 launches ahead and May 17, 2027 as the next free week when we read its pricing page on December 22, 2026. That is about 21 weeks. You also vote for five launches first. ${FREE_BADGE_RULE}`,
      launchNestsAngle: `LaunchNests has ${MAX_FREE_LAUNCHES_PER_WEEK} free slots a week and gives a free launch the next open week. The upcoming page shows how many slots are left. No badge or votes are needed.`,
      practicalTakeaway:
        "If you want to launch for free soon, check both queues on the day you submit. They change every week.",
    },
    {
      id: "paid-launch",
      title: `$19 per launch vs ${PREMIUM_PRICE} once`,
      subtitle: "What the first paid plan includes",
      competitorAngle:
        "Smol Launch Premium is $19 per launch. You pick any open week, skip the badge and votes, and keep a verified listing. It adds no ranking points. The $99 Maker Pass covers every launch for a year.",
      launchNestsAngle: `LaunchNests Premium is ${PREMIUM_PRICE} once per product. You pick ${PAID_WEEK_CHOICE} and get a permanent dofollow link, plus ${PROMOTED_PLACEMENT}. Votes still decide the weekly winners.`,
      practicalTakeaway:
        "These two plans are close in price. Choose by audience, and by whether you prefer a board with no paid placement in the ranking or a permanent dofollow link in writing.",
    },
    {
      id: "tech-stack",
      title: "Any indie product vs tech-stack discovery",
      subtitle: "How people find you after launch week",
      competitorAngle:
        "Smol Launch keeps your page in its launch archive and category pages, next to indie products of every kind. A field for the tools a product is built with is not stated on the pages we read.",
      launchNestsAngle: LAUNCHNESTS_ANGLES.techStack,
      practicalTakeaway:
        "A consumer app fits Smol Launch better. A developer tool, API or SaaS gets more relevant neighbours on LaunchNests.",
    },
  ],
  scenarios: [
    {
      id: "choose-smollaunch",
      title: "When Smol Launch is the better choice",
      badge: "Indie makers",
      badgeVariant: "hot",
      recommendedFor: "Indie products of any kind that can pay or wait",
      explanation:
        "Smol Launch has a longer record than LaunchNests, with 55 launch weeks run, a newsletter and a ranking that payment never affects.",
      bulletPoints: [
        "Your product isn't software for developers or businesses",
        "You want a newsletter feature and a Featured Spot in one $49 plan",
        "You launch at least six products a year and would use the $99 Maker Pass",
      ],
    },
    {
      id: "choose-launchnests",
      title: "When LaunchNests is the better choice",
      badge: "Developers",
      badgeVariant: "new",
      recommendedFor: "Developer tools, APIs and SaaS products",
      explanation:
        "LaunchNests has a shorter free queue than Smol Launch showed when we checked, and links products to the tools they are built with.",
      bulletPoints: [
        "You want a free launch in the next open week, with no votes to cast first and no badge rule to check",
        `You want a permanent dofollow link stated in the plan, for ${PREMIUM_PRICE} once`,
        "You want your product listed on the pages of the tools it uses",
      ],
    },
    {
      id: "choose-both",
      title: "Use both",
      badge: "Both",
      badgeVariant: "neutral",
      recommendedFor: "Makers planning several launches",
      explanation:
        "The free queues are separate, so you can hold a place on Smol Launch while you launch elsewhere.",
      bulletPoints: [
        "Join the Smol Launch free queue early, because the wait is months",
        "Launch on LaunchNests in the next open week",
      ],
    },
  ],
  canYouUseBoth: {
    heading: "Using Smol Launch and LaunchNests together",
    subheading: "Queue on one, launch on the other",
    description: "The long Smol Launch queue makes this easy to combine:",
    strategySteps: [
      {
        stepNumber: 1,
        title: "Take a place in the Smol Launch queue",
        timing: "Today",
        action:
          "Submit your product and vote for five launches. Add the badge if you want the dofollow link, or if the form asks for it. Or pay $19 to pick an open week.",
        outcome: "A launch week on Smol Launch, months ahead if it is free.",
      },
      {
        stepNumber: 2,
        title: "Launch on LaunchNests",
        timing: "Next open week",
        action: `Submit for free, or choose ${PAID_WEEK_CHOICE} with ${PREMIUM_PRICE} Premium. Tag the tools your product is built with.`,
        outcome:
          "A weekly launch, then permanent category, tech-stack and Markdown pages.",
      },
      {
        stepNumber: 3,
        title: "Use the first launch to improve the second",
        timing: "Before your Smol Launch week",
        action:
          "Rewrite your tagline and screenshots with the feedback you collected.",
        outcome: "A stronger page for the second launch.",
      },
    ],
    summary:
      "Smol Launch for a ranked weekly board of indie products; LaunchNests for a nearer free week and tech-stack pages.",
  },
  faqs: [
    {
      question: "Is Smol Launch free?",
      answer: `Yes, for a product's first launch. You vote for five other launches, then wait for a free week. ${FREE_BADGE_RULE} On December 22, 2026 the pricing page showed May 17, 2027 as the next free week, with 1,000 launches ahead.`,
    },
    {
      question: "How much does Smol Launch Premium cost?",
      answer:
        "Premium is $19 per launch: any open week, no badge and no votes. Premium+ is $49 and adds a one-week Featured Spot, a newsletter feature and priority review. The Maker Pass is $99 a year and makes every launch Premium.",
    },
    {
      question: "Does Smol Launch give a dofollow backlink?",
      answer:
        "Its launch guide says a free launch gets a dofollow link while the badge stays verified on your site, and a nofollow link without it. Premium includes a “verified listing” with no badge; the pricing page doesn't use the word dofollow. We check a real Smol Launch listing every week and publish the result on its directory page.",
    },
    {
      question: "How is LaunchNests different from Smol Launch?",
      answer: `Both run weekly launches from Monday to Monday. LaunchNests lists software only, links each product to the tools it is built with, and doesn't require a badge or votes for a free launch. Premium is ${PREMIUM_PRICE} once (${PREMIUM_PLUS_PRICE} for Premium+) and includes a permanent dofollow link. Smol Launch has run longer, accepts any kind of indie product and has a newsletter.`,
    },
  ],
}
