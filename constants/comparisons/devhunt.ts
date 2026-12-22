import type { PlatformComparison } from "@/types/comparison"
import { SITE_CONFIG } from "@/constants/site"
import {
  LAUNCHNESTS_ANGLES,
  LAUNCHNESTS_FACTS,
  LAUNCHNESTS_PROFILE,
  PREMIUM_PLUS_PRICE,
  PREMIUM_PRICE,
} from "@/constants/comparisons/launchnests"

export const DEVHUNT_COMPARISON: PlatformComparison = {
  slug: "devhunt",
  routePath: "/devhunt-alternative",
  targetKeyword: "DevHunt alternative",
  name: "DevHunt Alternative",
  comparedPlatformName: "DevHunt",
  metaTitle: "DevHunt Alternative: LaunchNests vs DevHunt",
  metaDescription:
    "On DevHunt a listing is free but a launch week costs $49. LaunchNests launches are free, with one-time upgrades. Compare links, audience and scope.",
  keywords: [
    "DevHunt alternative",
    "alternatives to DevHunt",
    "DevHunt vs LaunchNests",
    "sites like DevHunt",
    "launch developer tools",
    "dev tool launch platforms",
  ],
  canonicalUrl: `${SITE_CONFIG.url}/devhunt-alternative`,
  factsCheckedOn: "2026-12-22",
  sources: [
    { label: "DevHunt: FAQ", url: "https://devhunt.org/faq" },
    { label: "DevHunt: Home", url: "https://devhunt.org" },
  ],
  heroBadge: "Comparison guide",
  heroTitle: "DevHunt Alternative for Developer Tools",
  heroDescription:
    "DevHunt and LaunchNests are closer than most launch sites: both are for developer tools and both run weekly launches. DevHunt is older, open source and has a much larger audience. The main difference is cost: on DevHunt listing a tool is free but a launch week costs $49, while a LaunchNests launch is free. Link rules and what each site lists also differ.",
  comparedPlatformProfile: {
    name: "DevHunt",
    tagline: "Weekly launches for developer tools",
    websiteUrl: "https://devhunt.org",
    primaryAudience: "Developers looking for new developer tools.",
    discoveryLifespan:
      "Paid launches run for one week on the homepage; every tool, listed free or launched, keeps a permanent page.",
    pricingModel:
      "Free listing with a nofollow link. A launch costs $49 once (choose your week, newsletter spot, permanent dofollow link, own post on X, listed first on equal votes). Weekly super boosts $69-$199. Ads from $99 a week.",
    keyStrengths: [
      "Developer tools only, so the audience matches dev products",
      "Open source",
      "Large audience: DevHunt states 964,347 unique visitors since it started and 8,104 tools launched",
      "Weekly winners are featured in the newsletter and on social, and get a badge",
    ],
    keyLimitations: [
      "A free listing is a page, not a launch: taking part in a launch week costs $49",
      "Free listings get a nofollow link; dofollow needs the $49 launch",
      "Super boosts ($69-$199) open the week in the top spots on the homepage",
      "Voting needs a GitHub or Google sign-in",
    ],
  },
  launchNestsProfile: LAUNCHNESTS_PROFILE,
  quickComparisonDimensions: [
    {
      key: "cost",
      label: "Cost to launch",
      competitorValue: "$49 once; listing without a launch is free",
      launchNestsValue: LAUNCHNESTS_FACTS.cost,
    },
    {
      key: "window",
      label: "Launch window",
      competitorValue: "One week on the homepage (paid launches)",
      launchNestsValue: LAUNCHNESTS_FACTS.launchFormat,
    },
    {
      key: "freelink",
      label: "Dofollow link (free)",
      competitorValue: "No, free listings are nofollow",
      launchNestsValue: LAUNCHNESTS_FACTS.freeLink,
      description:
        "This is the biggest practical difference for a free listing.",
    },
    {
      key: "paidlink",
      label: "Dofollow link (paid)",
      competitorValue: "Permanent, with the $49 launch",
      launchNestsValue: LAUNCHNESTS_FACTS.paidLink,
    },
    {
      key: "boosts",
      label: "Paid ranking boosts",
      competitorValue: "Five weekly super boosts, $69-$199, for opening spots",
      launchNestsValue: `Premium+ (${PREMIUM_PLUS_PRICE}) gets top placement on directory pages`,
    },
    {
      key: "scope",
      label: "What it lists",
      competitorValue: "Developer tools only",
      launchNestsValue: LAUNCHNESTS_FACTS.focus,
    },
    {
      key: "techstack",
      label: "Tech-stack links",
      competitorValue: "Not part of the listing format",
      launchNestsValue: LAUNCHNESTS_FACTS.techStack,
    },
    {
      key: "audience",
      label: "Audience (self-reported)",
      competitorValue: "964,347 unique visitors since it started",
      launchNestsValue: LAUNCHNESTS_FACTS.audience,
    },
  ],
  deepDives: [
    {
      id: "links",
      title: "Free links: nofollow vs badge-based dofollow",
      subtitle: "What a free listing gives you",
      competitorAngle:
        "DevHunt's FAQ says every tool gets a permanent page with a nofollow link. The paid launch ($49 once) adds a permanent dofollow link, a choice of launch week, a newsletter spot and a boost.",
      launchNestsAngle: `LaunchNests free listings are nofollow by default and switch to dofollow while the LaunchNests badge is live on your site; we re-check the badge regularly. Premium (${PREMIUM_PRICE} once) gives a permanent dofollow link without the badge.`,
      practicalTakeaway: `If you don't want to pay, LaunchNests gives a way to a dofollow link; DevHunt doesn't. If you'll pay, compare $49 on DevHunt (larger audience) with ${PREMIUM_PRICE} on LaunchNests.`,
    },
    {
      id: "weekly",
      title: "Two weekly launch formats",
      subtitle: "How a launch week works",
      competitorAngle:
        "DevHunt shows a new batch of launches each week, and each launch costs $49. Super boosts ($69-$199) set the opening order and the order in the launch email; on the homepage the order then follows votes. The most-voted tools at the end of the week win and are featured in the Tuesday newsletter.",
      launchNestsAngle:
        "LaunchNests also runs weekly launches, and a free launch gets a full week. Community votes decide the weekly winners. Premium+ listings are pinned at the top of directory pages; there's no newsletter.",
      practicalTakeaway:
        "The formats are similar, but only LaunchNests has a free launch week. DevHunt's audience and newsletter are the main reasons to prefer it.",
    },
    {
      id: "tech-stack",
      title: "Tool pages vs tech-stack links",
      subtitle: "Discovery after the launch week",
      competitorAngle:
        "DevHunt lists developer tools. Its listings don't connect products to the tools they are built with.",
      launchNestsAngle: LAUNCHNESTS_ANGLES.techStack,
      practicalTakeaway:
        "LaunchNests also lists products built with developer tools, not only the tools themselves.",
    },
  ],
  scenarios: [
    {
      id: "choose-devhunt",
      title: "When DevHunt is the better choice",
      badge: "Dev audience",
      badgeVariant: "hot",
      recommendedFor: "Developer tools that want the larger dev audience",
      explanation:
        "DevHunt has a much bigger developer audience and a weekly newsletter.",
      bulletPoints: [
        "Your product is a developer tool",
        "You're willing to pay $49 for a dofollow link and newsletter spot",
        "You can bring voters during your launch week",
      ],
    },
    {
      id: "choose-launchnests",
      title: "When LaunchNests is the better choice",
      badge: "Free dofollow",
      badgeVariant: "new",
      recommendedFor: "Dev tools and products built with them",
      explanation:
        "LaunchNests has a free launch week and lists products as well as tools.",
      bulletPoints: [
        "You want a dofollow link without paying (by keeping the badge live)",
        "You want a launch week without paying for it",
        `You'd rather pay ${PREMIUM_PRICE} than $49 for a permanent dofollow link`,
        "Your product is built with developer tools but isn't one itself",
      ],
    },
    {
      id: "choose-both",
      title: "Use both",
      badge: "Both",
      badgeVariant: "neutral",
      recommendedFor: "Developer tools",
      explanation:
        "Both are built for developer tools; launching on both is normal.",
      bulletPoints: [
        "Launch on the two in different weeks so you can promote each",
        "List the tools you use on LaunchNests to appear on their pages",
      ],
    },
  ],
  canYouUseBoth: {
    heading: "Using DevHunt and LaunchNests together",
    subheading: "Two weekly launches, staggered",
    description:
      "Since both run weekly launches, stagger them so each gets your full attention:",
    strategySteps: [
      {
        stepNumber: 1,
        title: "Launch on LaunchNests",
        timing: "Week 1",
        action:
          "Launch on LaunchNests, list your tech stack, and add the badge to your site if you're on the free plan.",
        outcome: "A developer listing with stack links.",
      },
      {
        stepNumber: 2,
        title: "Launch on DevHunt",
        timing: "A later week",
        action:
          "Book a DevHunt launch week ($49), or add a free listing, and promote it to your audience.",
        outcome: "A second launch week in front of DevHunt's larger audience.",
      },
    ],
    summary:
      "DevHunt for audience; LaunchNests for cheaper links and stack-based discovery.",
  },
  faqs: [
    {
      question: "Is DevHunt free?",
      answer:
        "Partly. DevHunt's FAQ says listing a tool is free: you get a permanent page with a nofollow link. Taking part in a launch week costs $49 once, which includes your choice of week, a newsletter spot and a permanent dofollow link.",
    },
    {
      question: "Does DevHunt give a dofollow link?",
      answer:
        "Only on paid launches. Free listings are nofollow; paid launches get a permanent dofollow link.",
    },
    {
      question: "Is DevHunt open source?",
      answer: "Yes, according to its FAQ.",
    },
    {
      question: "How is LaunchNests different from DevHunt?",
      answer: `Both run weekly launches for developer products. A LaunchNests launch is free, while a DevHunt launch costs $49. LaunchNests free listings can get a dofollow link by keeping the badge live, its Premium plan is ${PREMIUM_PRICE} once, and it lists products built with developer tools as well as the tools. DevHunt has a much larger audience, a weekly newsletter and is open source.`,
    },
  ],
}
