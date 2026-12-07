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

export const SCROLLLAUNCH_COMPARISON: PlatformComparison = {
  slug: "scrolllaunch",
  routePath: ROUTES.SCROLLLAUNCH_ALTERNATIVE,
  targetKeyword: "ScrollLaunch alternative",
  name: "ScrollLaunch Alternative",
  comparedPlatformName: "ScrollLaunch",
  metaTitle: "ScrollLaunch Alternative: LaunchNests vs ScrollLaunch",
  metaDescription:
    "ScrollLaunch caps free weeks at 25 listings (50 from 2027) and charges $39 ($31.20 on holiday sale) for Premium; LaunchNests charges $15 one-time. Compare both.",
  keywords: [
    "ScrollLaunch alternative",
    "alternatives to ScrollLaunch",
    "ScrollLaunch vs LaunchNests",
    "sites like ScrollLaunch",
    "ScrollLaunch pricing",
    "where to launch software products",
  ],
  canonicalUrl: `${SITE_CONFIG.url}${ROUTES.SCROLLLAUNCH_ALTERNATIVE}`,
  factsCheckedOn: "2026-12-07",
  sources: [
    { label: "ScrollLaunch: Home", url: "https://www.scrolllaunch.com" },
    {
      label: "ScrollLaunch: Pricing",
      url: "https://www.scrolllaunch.com/pricing",
    },
  ],
  heroBadge: "Comparison guide",
  heroTitle:
    "ScrollLaunch Alternative for Developer Tools, SaaS and AI Products",
  heroDescription: `ScrollLaunch is a weekly product launch platform with up to 25 free listings a week through 2026 (50 from 2027) and badge-based dofollow links on the free plan. Its Premium tier is $39 one-time ($31.20 with HOLIDAY20 until Dec 31), adding a ~1,800-word /blog story and 4+ dofollow backlinks. LaunchNests offers a ${PREMIUM_PLAN.price} one-time permanent dofollow plan and tech-stack pages.`,
  comparedPlatformProfile: {
    name: "ScrollLaunch",
    tagline: "Weekly product launch platform with blog stories and ad bundles",
    websiteUrl: "https://www.scrolllaunch.com",
    primaryAudience:
      "Indie makers, SaaS founders and startups looking for weekly launch visibility and backlinks.",
    discoveryLifespan:
      "Weekly launch cohorts capped at 25 listings per week through 2026 (expanding to 50 per week from 2027), plus /blog stories on Premium.",
    pricingModel:
      "Free (up to 25 listings/week in 2026, 50 from 2027; dofollow while badge/link stays up). Premium $39 ($31.20 with HOLIDAY20 until Dec 31). 6-week ad bundles at $79.20 and $119.20 (sale prices).",
    keyStrengths: [
      "Free listings receive a dofollow link while the ScrollLaunch badge or link stays up on your site",
      "Premium ($39, $31.20 with HOLIDAY20 until Dec 31) includes an always-dofollow link, a ~1,800-word story on /blog, and 4+ dofollow backlinks",
      "Clear weekly cap of 25 listings/week through 2026 keeps cohorts manageable",
      "6-week ad bundles ($79.20 and $119.20 sale prices) for sustained visibility",
    ],
    keyLimitations: [
      "Free dofollow link depends on keeping the ScrollLaunch badge/link live",
      "Paid permanent dofollow starts at $39 ($31.20 on holiday sale) vs $15 on LaunchNests",
      "General startup catalog rather than developer tool tech-stack linking",
    ],
  },
  launchNestsProfile: LAUNCHNESTS_PROFILE,
  quickComparisonDimensions: [
    {
      key: "cost",
      label: "Cost to launch",
      competitorValue:
        "Free, or Premium $39 ($31.20 with HOLIDAY20 until Dec 31)",
      launchNestsValue: LAUNCHNESTS_FACTS.cost,
    },
    {
      key: "weeklycap",
      label: "Weekly free slot cap",
      competitorValue: "Up to 25 listings/week through 2026 (50 from 2027)",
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
        "Premium $39 ($31.20 sale): always-dofollow, ~1,800-word /blog story, 4+ dofollow backlinks",
      launchNestsValue: `${PREMIUM_PLAN.name} (${PREMIUM_PLAN.price}): permanent dofollow, pick any week, AI-written launch profile; ${PREMIUM_PLUS_PLAN.name} (${PREMIUM_PLUS_PLAN.price}): sticky top placement`,
    },
    {
      key: "ads",
      label: "Ad packages",
      competitorValue: "6-week ad bundles at $79.20 and $119.20 (sale prices)",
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
      competitorValue: "Not part of the listing format",
      launchNestsValue: LAUNCHNESTS_FACTS.techStack,
    },
    {
      key: "aiaccess",
      label: "AI & agent access",
      competitorValue: "Standard web pages",
      launchNestsValue: LAUNCHNESTS_FACTS.aiAccess,
    },
  ],
  deepDives: [
    {
      id: "free-links",
      title: "Free plan and badge rules",
      subtitle: "How both handle free dofollow links",
      competitorAngle:
        "ScrollLaunch lets free listings get a dofollow link as long as the ScrollLaunch badge or backlink stays live on your site, with cohorts capped at 25 listings/week through 2026 (50 from 2027).",
      launchNestsAngle:
        "LaunchNests free listings are nofollow by default and become dofollow while the LaunchNests badge stays active on your site, capped at 10 free slots per week.",
      practicalTakeaway:
        "Both reward a live badge with a dofollow link, so launching on both is straightforward if you are comfortable embedding both badges.",
    },
    {
      id: "paid-tiers",
      title: "Paid tiers: $39 ($31.20 sale) vs $15",
      subtitle: "What you get when you pay once",
      competitorAngle:
        "ScrollLaunch Premium costs $39 ($31.20 with HOLIDAY20 until Dec 31) and adds an always-dofollow link, a ~1,800-word editorial story on /blog, and 4+ dofollow backlinks.",
      launchNestsAngle: `LaunchNests ${PREMIUM_PLAN.name} costs ${PREMIUM_PLAN.price} one-time for a permanent dofollow link, your choice of launch week, a verified badge, and an AI-written launch profile (${PREMIUM_PLUS_PLAN.price} for ${PREMIUM_PLUS_PLAN.name} adds sticky top placement).`,
      practicalTakeaway:
        "Pay ScrollLaunch if you specifically want its ~1,800-word /blog story and 4+ backlinks; pay LaunchNests if you want a lower-cost permanent dofollow link and tech-stack indexing.",
    },
    {
      id: "tech-stack",
      title: "General launchpad vs developer tech-stack graph",
      subtitle: "Ongoing discovery after launch week",
      competitorAngle:
        "ScrollLaunch organizes launches by weekly cohorts and editorial blog posts without linking products to the developer tools they use.",
      launchNestsAngle: LAUNCHNESTS_ANGLES.techStack,
      practicalTakeaway:
        "Products built for developers or using popular frameworks gain extra internal links and discovery paths on LaunchNests.",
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
        "ScrollLaunch's Premium tier bundles a ~1,800-word /blog story and 4+ dofollow backlinks.",
      bulletPoints: [
        "You want a dedicated ~1,800-word story on ScrollLaunch's /blog",
        "You want 4+ dofollow backlinks for $39 ($31.20 with HOLIDAY20 until Dec 31)",
        "You are interested in 6-week ad bundles ($79.20 or $119.20 sale)",
      ],
    },
    {
      id: "choose-launchnests",
      title: "When LaunchNests is the better choice",
      badge: "Dev tools & $15",
      badgeVariant: "new",
      recommendedFor: "Dev tools, APIs and SaaS wanting $15 permanent dofollow",
      explanation:
        "LaunchNests is cheaper for a permanent dofollow link and connects products to their tech stacks.",
      bulletPoints: [
        `You want a permanent dofollow link for ${PREMIUM_PLAN.price} one-time`,
        "You build a developer tool or want your product linked from the tools it uses",
        "You want your listing exposed via /llms.txt, Markdown twins, MCP and CLI",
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
          "List your product and its tech stack on LaunchNests (free in the next open week or $15 Premium to pick your week).",
        outcome:
          "Permanent directory profile, stack links, and AI-readable Markdown copy.",
      },
      {
        stepNumber: 2,
        title: "Submit to ScrollLaunch",
        timing: "Same or next week",
        action:
          "Enter ScrollLaunch's free weekly cohort (up to 25/week in 2026) with its badge, or upgrade to Premium ($31.20–$39) for the /blog story.",
        outcome: "Second weekly launch cohort and additional dofollow links.",
      },
    ],
    summary:
      "ScrollLaunch for /blog story bundles; LaunchNests for $15 permanent dofollow and tech-stack discovery.",
  },
  faqs: [
    {
      question: "Is ScrollLaunch free?",
      answer:
        "Yes. ScrollLaunch offers a free listing capped at 25 listings per week through 2026 (50 per week from 2027). The link stays dofollow as long as you keep the ScrollLaunch badge or link up on your site.",
    },
    {
      question: "How much does ScrollLaunch Premium cost?",
      answer:
        "ScrollLaunch Premium is $39 one-time ($31.20 with code HOLIDAY20 until December 31, 2026). It includes an always-dofollow link, a ~1,800-word story on /blog, and 4+ dofollow backlinks. 6-week ad bundles are also offered at $79.20 and $119.20 (sale prices).",
    },
    {
      question: "How does LaunchNests compare to ScrollLaunch on price?",
      answer: `Both have a free tier with badge-based dofollow links. On paid plans, LaunchNests Premium is ${PREMIUM_PLAN.price} one-time (${PREMIUM_PLUS_PLAN.price} for Premium+), compared with $39 ($31.20 on holiday sale) for ScrollLaunch Premium.`,
    },
  ],
}
