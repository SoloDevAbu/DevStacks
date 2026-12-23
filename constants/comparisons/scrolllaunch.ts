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

export const SCROLLLAUNCH_COMPARISON: PlatformComparison = {
  slug: "scrolllaunch",
  routePath: ROUTES.SCROLLLAUNCH_ALTERNATIVE,
  targetKeyword: "ScrollLaunch alternative",
  name: "ScrollLaunch Alternative",
  comparedPlatformName: "ScrollLaunch",
  metaTitle: "ScrollLaunch Alternative: LaunchNests vs ScrollLaunch",
  metaDescription: `ScrollLaunch has a capped free queue and a $39 Premium launch. LaunchNests is free, or ${PREMIUM_PLAN.price} once for a permanent dofollow link. Compare both.`,
  keywords: [
    "ScrollLaunch alternative",
    "alternatives to ScrollLaunch",
    "ScrollLaunch vs LaunchNests",
    "sites like ScrollLaunch",
    "ScrollLaunch pricing",
    "where to launch software products",
  ],
  canonicalUrl: `${SITE_CONFIG.url}${ROUTES.SCROLLLAUNCH_ALTERNATIVE}`,
  factsCheckedOn: "2026-12-22",
  sources: [
    { label: "ScrollLaunch: Home", url: "https://www.scrolllaunch.com" },
    {
      label: "ScrollLaunch: Pricing",
      url: "https://www.scrolllaunch.com/pricing",
    },
    {
      label: "ScrollLaunch: Site overview for AI tools",
      url: "https://www.scrolllaunch.com/llms.txt",
    },
    {
      label: "ScrollLaunch: Products by technology",
      url: "https://www.scrolllaunch.com/tech",
    },
  ],
  heroBadge: "Comparison guide",
  heroTitle:
    "ScrollLaunch Alternative for Developer Tools, SaaS and AI Products",
  heroDescription: `ScrollLaunch is a weekly product launch platform with a weekly limit on free listings and badge-based dofollow links on the free plan. Its Premium launch is $39 per product, adding a blog story of about 1,800 words and 4+ dofollow backlinks. LaunchNests is free to launch, with a permanent dofollow link for ${PREMIUM_PLAN.price} one-time.`,
  comparedPlatformProfile: {
    name: "ScrollLaunch",
    tagline: "Weekly product launch platform with blog stories and ad bundles",
    websiteUrl: "https://www.scrolllaunch.com",
    primaryAudience:
      "Indie makers, SaaS founders and startups looking for weekly launch visibility and backlinks.",
    discoveryLifespan:
      "One week on the weekly board, with a limit on free listings (25 a week through 2026, 50 from 2027). Product pages stay up, and Premium adds a blog story.",
    pricingModel:
      "Free, in a queue. Launch sooner $19 (free launch moved to an earlier week). Premium $39 per product. Relaunch $15. Maker Pass $9 a month, $79 a year or $199 once. Ads from $19 a week, with 6-week bundles at $99 and $149. List prices; ScrollLaunch sometimes runs sales.",
    keyStrengths: [
      "Free listings receive a dofollow link while the ScrollLaunch badge or link stays up on your site",
      "Premium ($39) includes an always-dofollow link, a blog story of about 1,800 words, and 4+ dofollow backlinks",
      "Products are also listed on a page for each technology they use",
      "ScrollLaunch states 64,000+ monthly visitors and 8,008 newsletter subscribers",
    ],
    keyLimitations: [
      "The free queue is long: on December 22, 2026 the first open free week was 22 weeks away",
      "Free dofollow link depends on keeping the ScrollLaunch badge/link live",
      `An always-dofollow link starts at $39 vs ${PREMIUM_PLAN.price} on LaunchNests`,
      "General startup catalog rather than a developer-only one",
    ],
  },
  launchNestsProfile: LAUNCHNESTS_PROFILE,
  quickComparisonDimensions: [
    {
      key: "cost",
      label: "Cost to launch",
      competitorValue: "Free, $19 to launch sooner, or $39 Premium",
      launchNestsValue: LAUNCHNESTS_FACTS.cost,
    },
    {
      key: "queue",
      label: "Free launch date",
      competitorValue: "About 22 weeks out on December 22, 2026",
      launchNestsValue: LAUNCHNESTS_FACTS.freeQueue,
    },
    {
      key: "weeklycap",
      label: "Weekly free slot cap",
      competitorValue: "25 a week through 2026, 50 a week from 2027",
      launchNestsValue: `${MAX_FREE_LAUNCHES_PER_WEEK} free slots a week`,
    },
    {
      key: "freelink",
      label: "Dofollow link (free)",
      competitorValue: "Yes, while the badge/link stays up on your site",
      launchNestsValue: LAUNCHNESTS_FACTS.freeLink,
    },
    {
      key: "paidlink",
      label: "Paid dofollow & extras",
      competitorValue:
        "Premium $39: always dofollow, ~1,800-word blog story, 4+ dofollow backlinks",
      launchNestsValue: `${PREMIUM_PLAN.name} (${PREMIUM_PLAN.price}): permanent dofollow, pick ${PAID_WEEK_CHOICE}, AI-written launch profile, ${PROMOTED_PLACEMENT}; ${PREMIUM_PLUS_PLAN.name} (${PREMIUM_PLUS_PLAN.price}): the same, shown before ${PREMIUM_PLAN.name}`,
    },
    {
      key: "ads",
      label: "Ad packages",
      competitorValue: "$19 or $29 a week; 6-week bundles $99 or $149",
      launchNestsValue: "Weekly sidebar sponsorships with bundled tier perks",
    },
    {
      key: "focus",
      label: "What it lists",
      competitorValue: "Startups, SaaS and digital products",
      launchNestsValue: LAUNCHNESTS_FACTS.focus,
    },
    {
      key: "techstack",
      label: "Tech-stack links",
      competitorValue: "Pages that list products by technology",
      launchNestsValue: LAUNCHNESTS_FACTS.techStack,
    },
    {
      key: "aiaccess",
      label: "AI & agent access",
      competitorValue: "llms.txt, Markdown copies, MCP server, CLI and API",
      launchNestsValue: LAUNCHNESTS_FACTS.aiAccess,
    },
  ],
  deepDives: [
    {
      id: "free-links",
      title: "Free plan and badge rules",
      subtitle: "How both handle free dofollow links",
      competitorAngle:
        "ScrollLaunch lets free listings get a dofollow link as long as the ScrollLaunch badge or backlink stays live on your site, and re-checks it weekly. Free launches wait for an open week, and the number of free listings is limited: 25 a week through 2026, 50 a week from 2027.",
      launchNestsAngle: `LaunchNests free listings are nofollow by default and become dofollow while the LaunchNests badge stays active on your site. There are ${MAX_FREE_LAUNCHES_PER_WEEK} free slots a week, and you pick from the weeks that still have one.`,
      practicalTakeaway:
        "Both reward a live badge with a dofollow link, so the practical difference is how long you wait. Check both schedules before you plan a free launch.",
    },
    {
      id: "paid-tiers",
      title: `Paid tiers: $39 vs ${PREMIUM_PLAN.price}`,
      subtitle: "What you get when you pay once",
      competitorAngle:
        "ScrollLaunch Premium costs $39 per product and adds an always-dofollow link, placement above standard listings, a blog story of about 1,800 words, and 4+ dofollow backlinks. Launch sooner ($19) only moves a free launch to an earlier week.",
      launchNestsAngle: `LaunchNests ${PREMIUM_PLAN.name} costs ${PREMIUM_PLAN.price} one-time for a permanent dofollow link, your choice of launch week, a verified badge, an AI-written launch profile, and ${PROMOTED_PLACEMENT}. ${PREMIUM_PLUS_PLAN.name} (${PREMIUM_PLUS_PLAN.price}) listings are shown before ${PREMIUM_PLAN.name} ones.`,
      practicalTakeaway:
        `Pay ScrollLaunch if you specifically want its blog story and 4+ backlinks; choose LaunchNests ${PREMIUM_PLAN.name} if you want a permanent dofollow link for less (${PREMIUM_PLAN.price} against $39).`,
    },
    {
      id: "tech-stack",
      title: "Technology pages on both sites",
      subtitle: "Ongoing discovery after launch week",
      competitorAngle:
        "ScrollLaunch groups launches by week and also has pages that list its products by the technology they use. Its catalog covers startups and digital products in general.",
      launchNestsAngle: LAUNCHNESTS_ANGLES.techStack,
      practicalTakeaway:
        "Fill in your tech stack on both. LaunchNests goes further for developer products, because the tools themselves have full profiles that developers look up.",
    },
  ],
  scenarios: [
    {
      id: "choose-scrolllaunch",
      title: "When ScrollLaunch is the better choice",
      badge: "Blog & backlinks",
      badgeVariant: "hot",
      recommendedFor: "Founders wanting a long-form /blog story and 4+ backlinks",
      explanation:
        "ScrollLaunch's Premium tier bundles a blog story of about 1,800 words with 4+ dofollow backlinks.",
      bulletPoints: [
        "You want a dedicated story on ScrollLaunch's blog",
        "You want 4+ dofollow backlinks for $39",
        "You are interested in 6-week ad bundles ($99 or $149)",
      ],
    },
    {
      id: "choose-launchnests",
      title: "When LaunchNests is the better choice",
      badge: "Developers",
      badgeVariant: "new",
      recommendedFor: "Dev tools, APIs and technical SaaS",
      explanation:
        `LaunchNests ${PREMIUM_PLAN.name} (${PREMIUM_PLAN.price}) is cheaper for a permanent dofollow link, and the site is built around developer tools and the products made with them.`,
      bulletPoints: [
        `You want a permanent dofollow link for ${PREMIUM_PLAN.price} one-time`,
        "You build a developer tool or want your product linked from the tools it uses",
        "You want a free launch in the next week with an open slot",
      ],
    },
    {
      id: "choose-both",
      title: "Use both",
      badge: "Both",
      badgeVariant: "neutral",
      recommendedFor: "Bootstrapped launches",
      explanation:
        "Both have free weekly slots with badge-based dofollow links, so you can submit to both.",
      bulletPoints: [
        "Submit to both on the free tier and embed both badges",
        "Or pair a free listing on one with a paid permanent dofollow on the other",
      ],
    },
  ],
  canYouUseBoth: {
    heading: "Using ScrollLaunch and LaunchNests together",
    subheading: "Two weekly launches with complementary strengths",
    description:
      "Because both run weekly cohorts and offer free listings with badge-based dofollow links, you can run them side by side:",
    strategySteps: [
      {
        stepNumber: 1,
        title: "Submit to LaunchNests",
        timing: "Week 1",
        action:
          `List your product and its tech stack on LaunchNests (free in the next open week, or ${PREMIUM_PLAN.price} Premium to pick ${PAID_WEEK_CHOICE}).`,
        outcome:
          "Permanent directory profile, stack links, and AI-readable Markdown copy.",
      },
      {
        stepNumber: 2,
        title: "Submit to ScrollLaunch",
        timing: "Same week",
        action:
          "Join ScrollLaunch's free queue with its badge, or pay to launch sooner ($19) or for Premium with the blog story ($39).",
        outcome:
          "A second launch week booked, months later if you stay in the free queue.",
      },
    ],
    summary: `ScrollLaunch for its blog story bundle; LaunchNests for a sooner free launch and a ${PREMIUM_PLAN.price} permanent dofollow link.`,
  },
  faqs: [
    {
      question: "Is ScrollLaunch free?",
      answer:
        "Yes. ScrollLaunch has a free launch, limited to 25 listings a week through 2026 and 50 a week from 2027. Free launches wait for an open week: on December 22, 2026 the first one was about 22 weeks away. The link stays dofollow as long as you keep the ScrollLaunch badge or link up on your site.",
    },
    {
      question: "How much does ScrollLaunch Premium cost?",
      answer:
        "ScrollLaunch Premium has a list price of $39 per product, paid once. It includes an always-dofollow link, a blog story of about 1,800 words, and 4+ dofollow backlinks. ScrollLaunch sometimes runs sales, so check its pricing page.",
    },
    {
      question: "How does LaunchNests compare to ScrollLaunch on price?",
      answer: `Both have a free tier with badge-based dofollow links. On paid plans, LaunchNests Premium is ${PREMIUM_PLAN.price} one-time (${PREMIUM_PLUS_PLAN.price} for Premium+), compared with a $39 list price for ScrollLaunch Premium.`,
    },
  ],
}
