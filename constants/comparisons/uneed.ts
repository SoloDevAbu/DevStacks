import type { PlatformComparison } from "@/types/comparison"
import { SITE_CONFIG } from "@/constants/site"
import {
  LAUNCHNESTS_ANGLES,
  LAUNCHNESTS_FACTS,
  LAUNCHNESTS_PROFILE,
} from "@/constants/comparisons/launchnests"
import { MAX_FREE_LAUNCHES_PER_WEEK } from "@/constants/launches"
import { PLANS, TIER } from "@/constants/plans"

const PREMIUM_PRICE = PLANS[TIER.PREMIUM].price
const PREMIUM_PLUS_PRICE = PLANS[TIER.PREMIUM_PLUS].price

export const UNEED_COMPARISON: PlatformComparison = {
  slug: "uneed",
  routePath: "/uneed-alternative",
  targetKeyword: "Uneed alternative",
  name: "Uneed Alternative",
  comparedPlatformName: "Uneed",
  metaTitle:
    "Uneed Alternative (Dec 2026): Free Line Paused, Pricing & Link Rules",
  metaDescription:
    "Uneed's free line is paused until January 1 (Pro excepted); Fast-track is $19.99, Skip the line $39.99, and public reviews $197. How it compares with LaunchNests.",
  keywords: [
    "Uneed alternative",
    "alternatives to Uneed",
    "Uneed vs LaunchNests",
    "sites like Uneed",
    "Uneed free line paused",
    "Uneed pricing",
    "where to launch software products",
  ],
  canonicalUrl: `${SITE_CONFIG.url}/uneed-alternative`,
  factsCheckedOn: "2026-12-09",
  sources: [
    { label: "Uneed: Pricing", url: "https://www.uneed.best/pricing" },
    {
      label: "Uneed: How it works",
      url: "https://www.uneed.best/how-it-works",
    },
    { label: "Uneed: Home", url: "https://www.uneed.best" },
  ],
  heroBadge: "Comparison guide",
  heroTitle: "Uneed Alternative (Dec 2026): Free Line Paused, Pricing & Link Rules",
  heroDescription:
    "Uneed is an established launch site for makers with daily, weekly, monthly and yearly leaderboards. As of December 9, 2026, Uneed's free line is paused until January 1 (still open for Uneed Pro members), Fast-track is $19.99, and Skip the line is $39.99. LaunchNests is a smaller, developer-focused site where free launches go into the next open week and stay listed without a vote minimum.",
  comparedPlatformProfile: {
    name: "Uneed",
    tagline: "Launch site and tool directory for makers",
    websiteUrl: "https://www.uneed.best",
    primaryAudience:
      "Makers, indie founders and people looking for new tools, across development, design, marketing and business.",
    discoveryLifespan:
      "Launch day, plus rolling leaderboards for the day, week (last 7 days), month (last 30 days) and year. Product pages stay on Uneed permanently.",
    pricingModel:
      "Free line paused until January 1 (still open for Uneed Pro members; normally 50+ days out). Fast-track $19.99. Skip the line $39.99. Relaunch $15. Uneed Pro $99/year or $149 lifetime. Extra services such as public review ($197), newsletter sponsoring ($249) and directory submission ($249).",
    keyStrengths: [
      "Large maker audience: Uneed states 200K monthly visitors and a 30,000+ subscriber newsletter",
      "Podium badges for the top three, and the top three products are featured in the weekly newsletter",
      "Removes votes from batches of new accounts or a single IP",
      "Paid launches are never declined and get a dofollow link for life",
    ],
    keyLimitations: [
      "Free line is paused until January 1, except for Uneed Pro members (and assigns dates 50+ days out when open)",
      "Free submissions can be declined, often because the category is crowded",
      "Free launches need an upvote score of 10 to stay published and 20 for a dofollow link",
      "Uneed Pro members get a +3 vote multiplier",
    ],
  },
  launchNestsProfile: LAUNCHNESTS_PROFILE,
  quickComparisonDimensions: [
    {
      key: "cost",
      label: "Cost to launch",
      competitorValue:
        "Free line paused until Jan 1 (Pro excepted); $19.99 Fast-track / $39.99 Skip the line",
      launchNestsValue: LAUNCHNESTS_FACTS.cost,
    },
    {
      key: "queue",
      label: "Free launch date",
      competitorValue: "Paused until January 1 (still open for Uneed Pro)",
      launchNestsValue: LAUNCHNESTS_FACTS.freeQueue,
    },
    {
      key: "paidscheduling",
      label: "Choosing your date",
      competitorValue: "Skip the line, $39.99 (Fast-track is $19.99)",
      launchNestsValue: LAUNCHNESTS_FACTS.paidScheduling,
    },
    {
      key: "retention",
      label: "Staying listed (free)",
      competitorValue: "Upvote score of 10 or more on launch day",
      launchNestsValue: LAUNCHNESTS_FACTS.retention,
    },
    {
      key: "freelink",
      label: "Dofollow link (free)",
      competitorValue: "Upvote score of 20 or more",
      launchNestsValue: LAUNCHNESTS_FACTS.freeLink,
    },
    {
      key: "paidlink",
      label: "Dofollow link (paid)",
      competitorValue: "For life on Skip the line, Relaunch and Pro launches",
      launchNestsValue: LAUNCHNESTS_FACTS.paidLink,
    },
    {
      key: "subscription",
      label: "Membership",
      competitorValue:
        "Uneed Pro: $99/year or $149 lifetime, +3 vote multiplier",
      launchNestsValue: LAUNCHNESTS_FACTS.subscription,
    },
    {
      key: "extras",
      label: "Relaunch & paid review",
      competitorValue: "Relaunch $15; public review $197",
      launchNestsValue: "No paid reviews or relaunch fees yet",
    },
    {
      key: "focus",
      label: "What it lists",
      competitorValue:
        "Tools across development, design, marketing, business and more",
      launchNestsValue: LAUNCHNESTS_FACTS.focus,
    },
  ],
  deepDives: [
    {
      id: "waiting-line",
      title: "Paused free line vs next open week",
      subtitle: "When a free launch actually happens",
      competitorAngle:
        "Uneed's free line is paused until January 1, remaining open only for Uneed Pro members. Normally it assigns a date at least 50 days out and is moderated. Fast-track ($19.99) and Skip the line ($39.99) bypass the queue.",
      launchNestsAngle: `LaunchNests has ${MAX_FREE_LAUNCHES_PER_WEEK} free launch slots each week. When you submit you choose from the upcoming weeks that still have free slots, and Premium (${PREMIUM_PRICE}) lets you pick any upcoming week. Every submission is reviewed before it goes live.`,
      practicalTakeaway:
        "If you want a free launch in December, Uneed's standard free line is closed until January 1. LaunchNests lets you book an open upcoming week right away.",
    },
    {
      id: "vote-thresholds",
      title: "Upvote thresholds vs no minimum",
      subtitle: "What happens after launch day",
      competitorAngle:
        "On Uneed's free line, an upvote score of 20 or more earns a dofollow link, 10 to 19 keeps the product published with a nofollow link, and below 10 the product is removed from the line. Fast-track launches get a dofollow link from a score of 10. Skip the line, Relaunch ($15) and Pro launches get a dofollow link for life with no minimum.",
      launchNestsAngle: `${LAUNCHNESTS_ANGLES.retention} Free listings are nofollow by default and dofollow while the LaunchNests badge stays on your site; paid listings are dofollow permanently.`,
      practicalTakeaway:
        "Uneed's thresholds reward makers who can bring voters. On LaunchNests the free dofollow link depends on keeping the badge on your site, not on votes.",
    },
    {
      id: "tech-stack",
      title: "Tool listings vs tech-stack links",
      subtitle: "Discovery after the launch",
      competitorAngle:
        "Uneed lists products by category (development, design, marketing, business and others) with rolling leaderboards. Its listings don't connect a product to the developer tools it is built with.",
      launchNestsAngle: LAUNCHNESTS_ANGLES.techStack,
      practicalTakeaway:
        "For developer products, being listed on the pages of the tools you use is a source of discovery that lasts beyond the launch.",
    },
    {
      id: "pricing",
      title: "Pricing side by side",
      subtitle: "What each option costs (checked Dec 9, 2026)",
      competitorAngle:
        "Uneed: free line paused until Jan 1 (open for Pro); Fast-track $19.99; Skip the line $39.99; Relaunch $15; Uneed Pro $99/year or $149 lifetime (+3 vote multiplier, free monthly relaunches and Pro launches). Uneed also sells public reviews ($197), newsletter sponsoring ($249), and directory submission ($249).",
      launchNestsAngle:
        `LaunchNests: free; Premium ${PREMIUM_PRICE} one-time (choose any upcoming week, permanent dofollow link, priority placement and an AI-written launch profile); Premium+ ${PREMIUM_PLUS_PRICE} one-time (top placement across directory pages). There is no subscription.`,
      practicalTakeaway:
        "Uneed has more paid options and a larger audience to sell to. LaunchNests is cheaper and simpler, with a far smaller audience.",
    },
  ],
  scenarios: [
    {
      id: "choose-uneed",
      title: "When Uneed is the better choice",
      badge: "Makers",
      badgeVariant: "hot",
      recommendedFor: "Products with a maker audience and launch budget",
      explanation:
        "Uneed has a much larger audience and a busy community, making Fast-track ($19.99) or Skip the line ($39.99) worthwhile if you want immediate reach.",
      bulletPoints: [
        "You are happy to pay $19.99 / $39.99 (or hold Uneed Pro) while the free line is paused until Jan 1",
        "You can bring enough voters to reach the 10 and 20 upvote thresholds",
        "Your product isn't only for developers",
        "You want a shot at the weekly newsletter's top three",
      ],
    },
    {
      id: "choose-launchnests",
      title: "When LaunchNests is the better choice",
      badge: "Developers",
      badgeVariant: "new",
      recommendedFor: "Dev tools, APIs and technical SaaS",
      explanation:
        "LaunchNests suits developer products that want a free upcoming launch slot now and a listing that doesn't depend on votes.",
      bulletPoints: [
        "You want a free launch slot this month while Uneed's free line is paused",
        "You don't want your listing to depend on upvote thresholds",
        "You want your product linked from the pages of the tools it is built with",
      ],
    },
    {
      id: "choose-both",
      title: "Use both",
      badge: "Both",
      badgeVariant: "neutral",
      recommendedFor: "Most software launches",
      explanation:
        "Launch on LaunchNests first in an open week, then add Uneed when you're ready to pay or when the free line reopens on January 1.",
      bulletPoints: [
        "List on LaunchNests right away in an open weekly slot",
        "Pick a Fast-track ($19.99) / Skip the line ($39.99) date on Uneed, or wait for Jan 1",
        "Prepare your audience for your Uneed launch day",
      ],
    },
  ],
  canYouUseBoth: {
    heading: "Using Uneed and LaunchNests together",
    subheading: "Launch now while Uneed's free line is paused",
    description:
      "With Uneed's free line paused until January 1, you can still get a live launch and tech-stack links first. Here is one way to sequence them:",
    strategySteps: [
      {
        stepNumber: 1,
        title: "List on LaunchNests",
        timing: "Next open week",
        action:
          `Submit to LaunchNests in an open free slot (or ${PREMIUM_PRICE} Premium), list the tools your product is built with, and add the badge for a dofollow link.`,
        outcome: "A live developer listing with tech-stack links immediately.",
      },
      {
        stepNumber: 2,
        title: "Book Uneed (paid or Jan 1)",
        timing: "When ready for reach",
        action:
          "Use Uneed Fast-track ($19.99) or Skip the line ($39.99) while the free line is paused, or join the free queue once it reopens on January 1.",
        outcome: "Your Uneed launch date is locked in.",
      },
      {
        stepNumber: 3,
        title: "Launch on Uneed",
        timing: "Your Uneed date",
        action:
          "Point your audience to your Uneed launch to clear the upvote thresholds.",
        outcome:
          "Your Uneed launch, with the LaunchNests listing already in place.",
      },
    ],
    summary:
      "LaunchNests for immediate weekly slots and tech-stack discovery; Uneed for its larger maker audience and leaderboards.",
  },
  faqs: [
    {
      question: "Is Uneed free right now?",
      answer:
        "As of December 9, 2026, Uneed's free line is paused until January 1, remaining open only for Uneed Pro members. Paid options remain open: Fast-track ($19.99), Skip the line ($39.99), and Relaunch ($15).",
    },
    {
      question:
        "What happens if my product doesn't get enough upvotes on Uneed?",
      answer:
        "On the free line, an upvote score below 10 removes the product from the line, 10 to 19 keeps it published with a nofollow link, and 20 or more earns a dofollow link. Uneed applies this the day after your launch day. Skip the line ($39.99), Relaunch ($15) and Pro launches have no minimum and get a dofollow link for life.",
    },
    {
      question: "Does LaunchNests require upvotes to stay listed?",
      answer:
        "No. An approved LaunchNests listing stays live whatever its vote count; votes only decide its ranking during its launch week. Free listings are nofollow by default and dofollow while the LaunchNests badge stays on your site.",
    },
    {
      question: "How much does Uneed Pro and a public review cost?",
      answer:
        "Uneed's pricing page lists Pro at $99/year or $149 once for lifetime access (including a +3 vote multiplier, free line access while paused, and monthly relaunches). Paid public reviews are $197.",
    },
    {
      question: "How is LaunchNests different from Uneed?",
      answer:
        `LaunchNests is newer and smaller, and it only lists software. Free launches go into the next open week instead of a paused or 50+ day queue, there's no upvote threshold, paid plans are one-time (${PREMIUM_PRICE} or ${PREMIUM_PLUS_PRICE}), and products link to the tools they are built with. Uneed has a far larger audience, a newsletter and more paid services.`,
    },
    {
      question: "Can I list on both Uneed and LaunchNests?",
      answer:
        "Yes. A practical approach while Uneed's free line is paused until January 1 is to launch on LaunchNests first in an open December week, then launch on Uneed via Fast-track ($19.99), Skip the line ($39.99), or when the free line reopens.",
    },
  ],
}
