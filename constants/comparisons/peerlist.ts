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

const PEERLIST_HELP = "https://help.peerlist.io/individual"

export const PEERLIST_COMPARISON: PlatformComparison = {
  slug: "peerlist",
  directorySlug: "peerlist",
  routePath: ROUTES.PEERLIST_ALTERNATIVE,
  targetKeyword: "Peerlist alternative",
  name: "Peerlist Alternative",
  comparedPlatformName: "Peerlist Launchpad",
  metaTitle: "Peerlist Alternative: LaunchNests vs Peerlist Launchpad",
  metaDescription: `Peerlist Launchpad opens on Mondays and gives a backlink to the weekly top 5 only. LaunchNests is free, or ${PREMIUM_PRICE} once for permanent dofollow.`,
  keywords: [
    "Peerlist alternative",
    "Peerlist Launchpad alternative",
    "alternatives to Peerlist",
    "Peerlist vs LaunchNests",
    "sites like Peerlist Launchpad",
    "Peerlist Launchpad backlink",
    "where to launch side projects",
  ],
  canonicalUrl: `${SITE_CONFIG.url}${ROUTES.PEERLIST_ALTERNATIVE}`,
  factsCheckedOn: "2026-12-22",
  sources: [
    { label: "Peerlist: Launchpad", url: "https://peerlist.io/launchpad" },
    {
      label: "Peerlist Help: Launchpad FAQs",
      url: `${PEERLIST_HELP}/launchpad/frequently-asked-questions-about-spotlight-by-peerlist`,
    },
    {
      label: "Peerlist Help: How to launch a project",
      url: `${PEERLIST_HELP}/launchpad/how-to-launch-a-project-on-peerlist-launchpad`,
    },
    {
      label: "Peerlist Help: Rules and guidelines",
      url: `${PEERLIST_HELP}/launchpad/guidelines-faqs`,
    },
    {
      label: "Peerlist Help: Verification",
      url: `${PEERLIST_HELP}/peerlist-profile/verification`,
    },
    { label: "Peerlist: Advertise", url: "https://peerlist.io/ads" },
  ],
  heroBadge: "Comparison guide",
  heroTitle:
    "Peerlist Launchpad Alternative for Developer Tools, SaaS and AI Products",
  heroDescription: `Peerlist Launchpad is the weekly launch board of Peerlist, a professional network for developers and designers. Launches open on Mondays, need a verified personal profile, and only the week's top five projects are awarded a backlink. LaunchNests runs weekly launches for software, free or ${PREMIUM_PRICE} once for a permanent dofollow link.`,
  comparedPlatformProfile: {
    name: "Peerlist Launchpad",
    tagline:
      "Weekly launchpad for projects, inside a professional network for builders",
    websiteUrl: "https://peerlist.io/launchpad",
    primaryAudience:
      "Developers, designers and founders with a Peerlist profile. Peerlist states 52,000+ monthly active users.",
    discoveryLifespan:
      "A launch runs for one week. Projects are shown in random order on Monday and Tuesday, then ranked for the rest of the week.",
    pricingModel:
      "The Launchpad pages we read don't state a price for launching. A verified profile is required: workplace verification is free, identity verification has a one-time fee (amount not stated). Optional ads include a Featured Launch from $29 and a Launchpad Feed ad at $129/week.",
    keyStrengths: [
      "An existing network of developers and designers who can comment on your launch, with a profile that stays useful for hiring and networking",
      "Random order on Monday and Tuesday gives every project early exposure",
      "Accepts more than software: design projects, Figma files, ebooks, templates and UI kits",
      "The top three projects get a badge and are featured in Peerlist's newsletter and social channels",
    ],
    keyLimitations: [
      "Only the top five projects of the week are awarded a backlink, and whether it is dofollow is not stated",
      "You need a verified personal profile; company profiles can't launch",
      "Projects must be 100% complete on your profile, or the launch fails",
      "The launch window is Monday only, so on other days you schedule for a later Monday",
    ],
  },
  launchNestsProfile: LAUNCHNESTS_PROFILE,
  quickComparisonDimensions: [
    {
      key: "cost",
      label: "Cost to launch",
      competitorValue:
        "Not stated. Profile verification is free by workplace, or a one-time fee by ID",
      launchNestsValue: LAUNCHNESTS_FACTS.cost,
    },
    {
      key: "queue",
      label: "Free launch timing",
      competitorValue:
        "Free option and waiting time not stated; launches open every Monday",
      launchNestsValue: LAUNCHNESTS_FACTS.freeQueue,
    },
    {
      key: "window",
      label: "Launch window",
      competitorValue:
        "Join on Monday, 00:00 to 23:59 UTC; the launch runs for one week",
      launchNestsValue: LAUNCHNESTS_FACTS.launchFormat,
    },
    {
      key: "backlink",
      label: "Backlink",
      competitorValue: "Top 5 projects of the week only; link type not stated",
      launchNestsValue: LAUNCHNESTS_FACTS.linkPolicy,
    },
    {
      key: "eligibility",
      label: "Who can launch",
      competitorValue: "Individuals with a verified Peerlist profile",
      launchNestsValue: "Anyone signed in; every submission is reviewed",
    },
    {
      key: "ranking",
      label: "How ranking works",
      competitorValue:
        "Upvotes, comments, views, link visits and traction; verified profiles count for more",
      launchNestsValue: "Community votes decide the weekly winners",
    },
    {
      key: "promotion",
      label: "Paid promotion",
      competitorValue:
        "Featured Launch ad from $29; Launchpad Feed ad $129/week",
      launchNestsValue: `Either paid plan: ${PROMOTED_PLACEMENT}`,
    },
    {
      key: "focus",
      label: "What it lists",
      competitorValue:
        "Coding projects, design projects and digital products such as ebooks and templates",
      launchNestsValue: LAUNCHNESTS_FACTS.focus,
    },
    {
      key: "techstack",
      label: "Tech-stack links",
      competitorValue:
        "Projects have a tools and tech stack field; pages by tool not stated",
      launchNestsValue: LAUNCHNESTS_FACTS.techStack,
    },
  ],
  deepDives: [
    {
      id: "backlinks",
      title: "A backlink for the top five vs a rule you control",
      subtitle: "What each site says about the link to your product",
      competitorAngle:
        "Peerlist's help center says not every project receives a backlink: only the top five of the week are awarded one. It doesn't say whether that link is dofollow.",
      launchNestsAngle: `A free LaunchNests listing is dofollow while the LaunchNests badge is live on your site and nofollow without it. Premium (${PREMIUM_PRICE}) and Premium+ (${PREMIUM_PLUS_PRICE}) links are dofollow permanently. Votes don't affect the link.`,
      practicalTakeaway:
        "If the link matters, don't plan on a top-five finish. Launch on Peerlist for the audience, and get the link where the rule doesn't depend on ranking.",
    },
    {
      id: "profile-first",
      title: "Profile first vs product first",
      subtitle: "What you need before you can launch",
      competitorAngle:
        "Peerlist launches a project from your personal profile. You verify the profile by workplace or ID, add the project, complete every required field, and launch it on a Monday. Company profiles can't launch, and SEO agencies can't launch for clients.",
      launchNestsAngle: `On LaunchNests the product is the listing. You submit its URL, tag the tools it is built with and launch in the next open week (${MAX_FREE_LAUNCHES_PER_WEEK} free slots a week), or pick ${PAID_WEEK_CHOICE} with ${PREMIUM_PRICE} Premium.`,
      practicalTakeaway:
        "Peerlist suits a maker building a personal reputation. LaunchNests suits a product that should be found on its own, including one launched by a company.",
    },
    {
      id: "tech-stack",
      title: "Community feed vs tech-stack discovery",
      subtitle: "How people find you after launch week",
      competitorAngle:
        "Peerlist has a social feed, jobs and profiles around the Launchpad, so your launch reaches people who already use the network. Past weeks have their own Launchpad pages.",
      launchNestsAngle: LAUNCHNESTS_ANGLES.techStack,
      practicalTakeaway:
        "Peerlist gives you people to talk to in launch week. LaunchNests gives you pages that developers researching a tool can still find later.",
    },
  ],
  scenarios: [
    {
      id: "choose-peerlist",
      title: "When Peerlist Launchpad is the better choice",
      badge: "Community",
      badgeVariant: "hot",
      recommendedFor:
        "Developers and designers who want feedback from a professional network",
      explanation:
        "Peerlist has a far larger active community than LaunchNests, and your launch also builds your own profile.",
      bulletPoints: [
        "You want comments from developers and designers more than a guaranteed link",
        "You are launching a design project, template, ebook or portfolio, which LaunchNests doesn't list",
        "You also want a public profile for jobs or freelance work",
      ],
    },
    {
      id: "choose-launchnests",
      title: "When LaunchNests is the better choice",
      badge: "Developers",
      badgeVariant: "new",
      recommendedFor: "Developer tools, APIs and SaaS products",
      explanation:
        "LaunchNests has a stated link rule for every listing and connects products to the tools they are built with.",
      bulletPoints: [
        `You want a dofollow link that doesn't depend on ranking: free with the badge, or ${PREMIUM_PRICE} once`,
        "You are launching as a company and don't want to verify a personal profile",
        "You want your product listed on the pages of the tools it uses",
      ],
    },
    {
      id: "choose-both",
      title: "Use both",
      badge: "Both",
      badgeVariant: "neutral",
      recommendedFor: "Solo makers launching software",
      explanation:
        "Both run weekly launches that start on Monday, so you can take them one after the other.",
      bulletPoints: [
        "Launch on Peerlist in a week when you can answer comments",
        "Launch on LaunchNests in another week for the stack pages and the link",
      ],
    },
  ],
  canYouUseBoth: {
    heading: "Using Peerlist Launchpad and LaunchNests together",
    subheading: "Two Mondays, two different audiences",
    description:
      "Spread the launches over two weeks so you have time to reply on each site:",
    strategySteps: [
      {
        stepNumber: 1,
        title: "Prepare your Peerlist profile",
        timing: "A week before",
        action:
          "Verify your profile, add the project and complete every field. Schedule the launch for a Monday.",
        outcome:
          "Your project can go live on Monday without failing the check.",
      },
      {
        stepNumber: 2,
        title: "Launch on Peerlist",
        timing: "Monday, launch week",
        action:
          "Reply to comments and share the launch outside Peerlist. Its rules warn against asking members for upvotes.",
        outcome:
          "Feedback from developers and designers, and a backlink if you finish in the top five.",
      },
      {
        stepNumber: 3,
        title: "Launch on LaunchNests",
        timing: "Next open week",
        action: `Submit for free, or choose ${PAID_WEEK_CHOICE} with ${PREMIUM_PRICE} Premium. Tag the tools your product is built with.`,
        outcome:
          "A weekly launch, then permanent category, tech-stack and Markdown pages.",
      },
    ],
    summary:
      "Peerlist for feedback and reputation; LaunchNests for tech-stack pages and a link that doesn't depend on ranking.",
  },
  faqs: [
    {
      question: "Is Peerlist Launchpad free?",
      answer:
        "Peerlist's Launchpad and help pages don't state a price for launching, so we list it as not stated. You do need a verified profile: workplace verification is free, and identity verification has a one-time fee whose amount isn't stated. Peerlist also sells optional ads, such as a Featured Launch from $29.",
    },
    {
      question: "Does Peerlist give a dofollow backlink?",
      answer:
        "Peerlist says only the top five projects of the week are awarded a backlink. It doesn't say whether that link is dofollow. We can't measure it either, because Peerlist answers automated requests with a bot check.",
    },
    {
      question: "When can you launch on Peerlist?",
      answer:
        "Launches open every Monday from 00:00 to 23:59 UTC and run for a week. On other days you can schedule a launch. The project must be 100% complete on your profile, or the launch fails.",
    },
    {
      question: "What is the best Peerlist Launchpad alternative?",
      answer: `For developer tools, APIs and SaaS, LaunchNests is a weekly alternative with a stated link rule: dofollow while the badge is live on a free listing, or permanently for ${PREMIUM_PRICE} once (${PREMIUM_PLUS_PRICE} for Premium+). It is newer and much smaller than Peerlist, so if community feedback matters most, Peerlist is the better choice.`,
    },
  ],
}
