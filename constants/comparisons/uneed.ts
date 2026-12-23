import type { PlatformComparison } from "@/types/comparison"
import { PAID_WEEK_CHOICE } from "@/constants/plans"
import { SITE_CONFIG } from "@/constants/site"
import {
  LAUNCHNESTS_ANGLES,
  LAUNCHNESTS_FACTS,
  LAUNCHNESTS_PROFILE,
  PREMIUM_PLUS_PRICE,
  PREMIUM_PRICE,
  PROMOTED_PLACEMENT,
} from "@/constants/comparisons/launchnests"
import { MAX_FREE_LAUNCHES_PER_WEEK } from "@/constants/launches"

const PAGE_TITLE = "Uneed Alternative: Free Line, Pricing & Link Rules"

export const UNEED_COMPARISON: PlatformComparison = {
  slug: "uneed",
  routePath: "/uneed-alternative",
  targetKeyword: "Uneed alternative",
  name: "Uneed Alternative",
  comparedPlatformName: "Uneed",
  metaTitle: PAGE_TITLE,
  metaDescription:
    "Uneed's free line gives a launch date 50+ days out, with vote minimums. Compare its $19.99 and $39.99 paid launches with LaunchNests' free weekly slots.",
  keywords: [
    "Uneed alternative",
    "alternatives to Uneed",
    "Uneed vs LaunchNests",
    "sites like Uneed",
    "Uneed free line",
    "Uneed pricing",
    "where to launch software products",
  ],
  canonicalUrl: `${SITE_CONFIG.url}/uneed-alternative`,
  factsCheckedOn: "2026-12-22",
  sources: [
    { label: "Uneed: Pricing", url: "https://www.uneed.best/pricing" },
    {
      label: "Uneed: How it works",
      url: "https://www.uneed.best/how-it-works",
    },
    { label: "Uneed: Home", url: "https://www.uneed.best" },
  ],
  heroBadge: "Comparison guide",
  heroTitle: PAGE_TITLE,
  heroDescription:
    "Uneed is an established launch site for makers with daily, weekly, monthly and yearly leaderboards. Its free line gives you a launch date at least 50 days out, Fast-track is $19.99, and Skip the line is $39.99. LaunchNests is a smaller, developer-focused site where free launches go into the next open week and stay listed without a vote minimum.",
  comparedPlatformProfile: {
    name: "Uneed",
    tagline: "Launch site and tool directory for makers",
    websiteUrl: "https://www.uneed.best",
    primaryAudience:
      "Makers, indie founders and people looking for new tools, across development, design, marketing and business.",
    discoveryLifespan:
      "Launch day, plus rolling leaderboards for the day, week (last 7 days), month (last 30 days) and year. Product pages stay on Uneed permanently.",
    pricingModel:
      "Free line with a date at least 50 days out. Fast-track $19.99 (about 14 days out). Skip the line $39.99 (pick your date). Relaunch $15. Uneed Pro $99/year, or monthly. Extra services such as public review ($197), newsletter sponsoring ($249) and directory submission ($249).",
    keyStrengths: [
      "Large maker audience: Uneed states 200K monthly visitors and a 34,000-subscriber newsletter",
      "Podium badges for the top three, and the top three products are featured in the weekly newsletter",
      "Removes votes from batches of new accounts or a single IP",
      "Paid launches are never declined. Skip the line, Relaunch and Pro launches get a dofollow link for life; Fast-track needs an upvote score of 10",
    ],
    keyLimitations: [
      "Free launches get a date at least 50 days out, and Uneed has paused its free line before",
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
        "Free, $19.99 Fast-track or $39.99 Skip the line",
      launchNestsValue: LAUNCHNESTS_FACTS.cost,
    },
    {
      key: "queue",
      label: "Free launch date",
      competitorValue: "At least 50 days out",
      launchNestsValue: LAUNCHNESTS_FACTS.freeQueue,
    },
    {
      key: "paidscheduling",
      label: "Choosing your date",
      competitorValue: "Skip the line, $39.99 (Fast-track, $19.99, is about 14 days out)",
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
      competitorValue: "Uneed Pro: $99/year or monthly, +3 vote multiplier",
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
      title: "50-day free line vs next open week",
      subtitle: "When a free launch actually happens",
      competitorAngle:
        "Uneed's free line is moderated and assigns a date at least 50 days out. Fast-track ($19.99) launches in about 14 days, and Skip the line ($39.99) lets you pick the date. Uneed can pause the free line: it was closed when we checked on December 9, 2026 and open again on December 22.",
      launchNestsAngle: `LaunchNests has ${MAX_FREE_LAUNCHES_PER_WEEK} free launch slots each week. When you submit you choose from the upcoming weeks that still have free slots, and Premium (${PREMIUM_PRICE}) lets you pick ${PAID_WEEK_CHOICE}. Every submission is reviewed before it goes live.`,
      practicalTakeaway:
        "If you want a free launch soon, book an open LaunchNests week now and treat Uneed's free line as a launch two months from now.",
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
      subtitle: "What each option costs (checked December 22, 2026)",
      competitorAngle:
        "Uneed: free line; Fast-track $19.99; Skip the line $39.99; Relaunch $15; Uneed Pro $99/year or monthly (+3 vote multiplier and one free relaunch a month). Uneed also sells public reviews ($197), newsletter sponsoring ($249), and directory submission ($249).",
      launchNestsAngle:
        `LaunchNests: free; Premium ${PREMIUM_PRICE} one-time (choose ${PAID_WEEK_CHOICE}, permanent dofollow link, an AI-written launch profile and ${PROMOTED_PLACEMENT}); Premium+ ${PREMIUM_PLUS_PRICE} one-time (the same, shown before Premium listings). There is no subscription.`,
      practicalTakeaway:
        `Uneed has more paid options and a much larger audience to sell to. LaunchNests is simpler. Premium (${PREMIUM_PRICE}) costs less than Fast-track ($19.99); Premium+ (${PREMIUM_PLUS_PRICE}) costs more than Fast-track but less than Skip the line ($39.99).`,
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
        "You can wait 50+ days for a free date, or are happy to pay $19.99 or $39.99",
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
        "You want a free launch sooner than Uneed's 50-day free line allows",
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
        "Launch on LaunchNests first in an open week, and join Uneed's line at the same time so its date arrives later.",
      bulletPoints: [
        "List on LaunchNests right away in an open weekly slot",
        "Join Uneed's free line, or pay for Fast-track ($19.99) or Skip the line ($39.99)",
        "Prepare your audience for your Uneed launch day",
      ],
    },
  ],
  canYouUseBoth: {
    heading: "Using Uneed and LaunchNests together",
    subheading: "Launch now while you wait for your Uneed date",
    description:
      "Uneed's free line gives you a date at least 50 days out, so you can get a live launch and tech-stack links first. Here is one way to sequence them:",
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
        title: "Book your Uneed date",
        timing: "Same week",
        action:
          "Join Uneed's free line, or use Fast-track ($19.99) or Skip the line ($39.99) for an earlier date.",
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
      question: "Is Uneed free?",
      answer:
        "Yes. Uneed's free line gives you a launch date at least 50 days out, and submissions are moderated. Uneed sometimes pauses it: it was closed on December 9, 2026 and open again on December 22, so check its pricing page. Paid options are Fast-track ($19.99), Skip the line ($39.99) and Relaunch ($15).",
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
        "No. An approved LaunchNests listing stays live whatever its vote count; community votes decide the weekly winners, not whether you stay listed. Free listings are nofollow by default and dofollow while the LaunchNests badge stays on your site.",
    },
    {
      question: "How much does Uneed Pro and a public review cost?",
      answer:
        "Uneed's pricing page lists Pro at $99 a year, with a monthly option. It includes a +3 vote multiplier and one free relaunch a month; yearly plans add a free Skip the line launch. Paid public reviews are $197.",
    },
    {
      question: "How is LaunchNests different from Uneed?",
      answer:
        `LaunchNests is newer and smaller, and it only lists software. Free launches go into the next open week instead of a line that is at least 50 days long, there's no upvote threshold, paid plans are one-time (${PREMIUM_PRICE} or ${PREMIUM_PLUS_PRICE}), and products link to the tools they are built with. Uneed has a far larger audience, a newsletter and more paid services.`,
    },
    {
      question: "Can I list on both Uneed and LaunchNests?",
      answer:
        "Yes. A practical approach is to launch on LaunchNests first in an open week and join Uneed's line at the same time. Your Uneed launch then follows 50 or more days later, or sooner with Fast-track ($19.99) or Skip the line ($39.99).",
    },
  ],
}
