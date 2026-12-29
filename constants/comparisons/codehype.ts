import type { PlatformComparison } from "@/types/comparison"
import { PAID_WEEK_CHOICE } from "@/constants/plans"
import { SITE_CONFIG } from "@/constants/site"
import {
  LAUNCHNESTS_ANGLES,
  LAUNCHNESTS_FACTS,
  LAUNCHNESTS_PROFILE,
  PREMIUM_PLUS_PRICE,
  PREMIUM_PRICE,
} from "@/constants/comparisons/launchnests"

export const CODEHYPE_COMPARISON: PlatformComparison = {
  slug: "codehype",
  routePath: "/codehype-alternative",
  targetKeyword: "CodeHype alternative",
  name: "CodeHype Alternative",
  comparedPlatformName: "CodeHype",
  metaTitle: "CodeHype Alternative: LaunchNests vs CodeHype",
  metaDescription:
    "CodeHype ties its free dofollow link to a badge. LaunchNests gives every approved listing one. Compare free queues, one-time plans, focus and audience.",
  keywords: [
    "CodeHype alternative",
    "alternatives to CodeHype",
    "CodeHype vs LaunchNests",
    "sites like CodeHype",
    "AI product launch sites",
    "where to launch software products",
  ],
  canonicalUrl: `${SITE_CONFIG.url}/codehype-alternative`,
  factsCheckedOn: "2026-12-22",
  sources: [
    {
      label: "CodeHype: Pricing and FAQ",
      url: "https://www.codehype.ai/pricing",
    },
    { label: "CodeHype: Submit", url: "https://www.codehype.ai/submit" },
    {
      label: "CodeHype: Why CodeHype",
      url: "https://www.codehype.ai/why-codehype",
    },
    {
      label: "CodeHype: Site overview for AI tools",
      url: "https://www.codehype.ai/llms.txt",
    },
  ],
  heroBadge: "Comparison guide",
  heroTitle: "CodeHype Alternative for Developer Tools and Software",
  heroDescription:
    `CodeHype is a launch site and directory for AI tools, SaaS and startups, with weekly winners and a large social following. CodeHype gives free listings a dofollow link while its badge stays live; LaunchNests gives one to every approved listing. Paid plans on both are one-time: CodeHype charges $15 or $25, LaunchNests ${PREMIUM_PRICE} or ${PREMIUM_PLUS_PRICE}. The differences are focus, queue and audience.`,
  comparedPlatformProfile: {
    name: "CodeHype",
    tagline: "Launch site for AI tools, SaaS and startups",
    websiteUrl: "https://www.codehype.ai",
    primaryAudience: "People looking for AI tools, SaaS and new startups.",
    discoveryLifespan:
      "One-week launch board with a top three each week, plus a permanent product page.",
    pricingModel:
      "Free launch in a 14-day queue, badge required. Plus $15 (pick your date, permanent dofollow, no badge) and Pro $25 (adds 7 days on the homepage, 2 extra backlinks and a 1,500-word blog post), one-time per product. Homepage ads $79-$99 a month, Instagram campaigns from $250, directory submission $49-$149.",
    keyStrengths: [
      "Free listings get a dofollow link while the badge stays verified (re-checked every 3 days)",
      "Plus ($15) gives a permanent dofollow link, date selection, and no badge requirement",
      "Pro ($25) includes 7 days on the homepage, 2 extra backlinks, and a 1,500-word dedicated blog post",
      "Large social following: CodeHype states a 170K+ combined audience, mostly Instagram and YouTube",
    ],
    keyLimitations: [
      "Free launches wait in a 14-day queue",
      "Free listings need the badge installed",
      "Focused on AI tools and SaaS rather than developer tools",
    ],
  },
  launchNestsProfile: LAUNCHNESTS_PROFILE,
  quickComparisonDimensions: [
    {
      key: "cost",
      label: "Cost to launch",
      competitorValue: "Free, or Plus $15 / Pro $25 one-time",
      launchNestsValue: LAUNCHNESTS_FACTS.cost,
    },
    {
      key: "queue",
      label: "Free launch timing",
      competitorValue: "14-day queue",
      launchNestsValue: LAUNCHNESTS_FACTS.freeQueue,
    },
    {
      key: "window",
      label: "Launch window",
      competitorValue: "One week on the weekly launch board",
      launchNestsValue: LAUNCHNESTS_FACTS.launchFormat,
    },
    {
      key: "freelink",
      label: "Dofollow link (free)",
      competitorValue: "While the badge stays verified",
      launchNestsValue: LAUNCHNESTS_FACTS.linkPolicy,
    },
    {
      key: "paidlink",
      label: "Dofollow link (paid)",
      competitorValue:
        "Permanent on Plus ($15, no badge); Pro ($25) adds 7 days on homepage, 2 extra backlinks & 1,500-word blog post",
      launchNestsValue: LAUNCHNESTS_FACTS.linkPolicy,
    },
    {
      key: "review",
      label: "Review",
      competitorValue: "Every launch, including paid, is reviewed by a person",
      launchNestsValue: "Every submission is reviewed",
    },
    {
      key: "focus",
      label: "What it lists",
      competitorValue: "AI tools, SaaS and startups",
      launchNestsValue: LAUNCHNESTS_FACTS.focus,
    },
    {
      key: "techstack",
      label: "Tech-stack links",
      competitorValue:
        "Optional tech-stack field; links to tool pages not stated",
      launchNestsValue: LAUNCHNESTS_FACTS.techStack,
    },
    {
      key: "audience",
      label: "Audience (self-reported)",
      competitorValue: "170K+ across its social channels",
      launchNestsValue: LAUNCHNESTS_FACTS.audience,
    },
  ],
  deepDives: [
    {
      id: "links",
      title: "Different link rules",
      subtitle: "Badge-based vs the same for everyone",
      competitorAngle:
        "CodeHype's free launch links to your site as dofollow while its badge stays verified on your site, and it re-checks every 3 days. Plus ($15) gives a permanent dofollow link, date selection, and no badge; Pro ($25) adds 7 days on the homepage, 2 extra backlinks, and a 1,500-word dedicated blog post.",
      launchNestsAngle: `On LaunchNests every approved listing gets the same dofollow link, with no badge. Premium (${PREMIUM_PRICE}) and Premium+ (${PREMIUM_PLUS_PRICE}) are for launch week, placement and a launch story.`,
      practicalTakeaway:
        `LaunchNests Premium (${PREMIUM_PRICE}) and CodeHype Plus ($15) are close on price. Above them, CodeHype Pro ($25) costs less than LaunchNests Premium+ (${PREMIUM_PLUS_PRICE}). Choose on audience and focus.`,
    },
    {
      id: "queue",
      title: "14-day queue vs next open week",
      subtitle: "When a free launch goes live",
      competitorAngle:
        "Free launches on CodeHype join a 14-day queue. Plus ($15) lets you pick your launch date, and every launch still goes through human review.",
      launchNestsAngle:
        `Free LaunchNests launches go into an upcoming week that still has free slots, and Premium lets you pick ${PAID_WEEK_CHOICE}. Every submission is reviewed.`,
      practicalTakeaway: "Similar waits; neither takes months.",
    },
    {
      id: "tech-stack",
      title: "AI directory vs tech-stack links",
      subtitle: "Who finds you afterwards",
      competitorAngle:
        "CodeHype is organised around AI tools, SaaS and startups by category, with weekly winners. Its submit form has an optional tech-stack field, but its pages don't mention linking a product to a page for each tool.",
      launchNestsAngle: LAUNCHNESTS_ANGLES.techStack,
      practicalTakeaway:
        "AI and consumer SaaS may fit CodeHype's audience better; developer products fit LaunchNests.",
    },
  ],
  scenarios: [
    {
      id: "choose-codehype",
      title: "When CodeHype is the better choice",
      badge: "AI tools",
      badgeVariant: "hot",
      recommendedFor: "AI tools and SaaS aimed at a broad audience",
      explanation:
        "CodeHype's audience is larger and centred on AI tools and social channels.",
      bulletPoints: [
        "Your product is an AI tool or general SaaS",
        "You want a week on the homepage and a blog post for $25",
        "You want exposure through its Instagram and YouTube following",
      ],
    },
    {
      id: "choose-launchnests",
      title: "When LaunchNests is the better choice",
      badge: "Developers",
      badgeVariant: "new",
      recommendedFor: "Dev tools, APIs and technical SaaS",
      explanation:
        "LaunchNests is built around developer products and their stacks.",
      bulletPoints: [
        "Your audience is developers",
        "You want your product linked from the pages of the tools it is built with",
        "You want developers who look up a tool to find the products built with it",
      ],
    },
    {
      id: "choose-both",
      title: "Use both",
      badge: "Both",
      badgeVariant: "neutral",
      recommendedFor: "AI products with a developer audience",
      explanation:
        "The two free launches don't get in each other's way, and only CodeHype needs a badge.",
      bulletPoints: [
        "Submit to both on the free plan",
        "Add the CodeHype badge to your site",
      ],
    },
  ],
  canYouUseBoth: {
    heading: "Using CodeHype and LaunchNests together",
    subheading: "Two free launches",
    description:
      "Both have a free launch, so listing on both costs nothing but the CodeHype badge:",
    strategySteps: [
      {
        stepNumber: 1,
        title: "Submit to both",
        timing: "Day 1",
        action:
          "Submit to CodeHype (14-day queue) and LaunchNests (next open week).",
        outcome: "Two launches within a few weeks.",
      },
      {
        stepNumber: 2,
        title: "Add the CodeHype badge",
        timing: "Before each launch",
        action: "Put the CodeHype badge on your site and keep it there.",
        outcome: "Dofollow links from both free listings.",
      },
    ],
    summary: "CodeHype for AI and SaaS audiences; LaunchNests for developers.",
  },
  faqs: [
    {
      question: "Is CodeHype free?",
      answer:
        "Yes. CodeHype's free launch costs $0 and joins a 14-day queue. You install its badge to verify ownership and unlock a dofollow link. Plus ($15) lets you pick your date with no badge, and Pro ($25) adds 7 days on the homepage, 2 extra backlinks, and a 1,500-word dedicated blog post.",
    },
    {
      question: "Does CodeHype give a dofollow link?",
      answer:
        "Yes. Free listings are dofollow while the badge stays verified on your site (CodeHype re-checks every 3 days), and Plus and Pro include a permanent dofollow link.",
    },
    {
      question: "How is LaunchNests different from CodeHype?",
      answer:
        `The link models are similar, and so are the entry prices: LaunchNests Premium is ${PREMIUM_PRICE} and CodeHype Plus is $15. LaunchNests Premium+ (${PREMIUM_PLUS_PRICE}) costs more than CodeHype Pro ($25). LaunchNests focuses on developer tools and the products built with them, and links products to a page for each tool in their stack. CodeHype focuses on AI tools and SaaS and has a much larger social audience. Both publish an /llms.txt file and an MCP server for AI assistants.`,
    },
  ],
}
