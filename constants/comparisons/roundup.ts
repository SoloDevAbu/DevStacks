import { GUIDE_SLUGS } from "@/constants/guides/slugs"
import { getLaunchDirectory } from "@/constants/launch-directories"
import { PLANS, TIER } from "@/constants/plans"
import { ROUTES } from "@/constants/routes"
import type {
  ComparisonFaqItem,
  ProductHuntAlternativeItem,
  ProductHuntCommunityChannel,
  RoundupGroupId,
} from "@/types/comparison"
import type { LaunchDirectory } from "@/types/directory"

export const PRODUCT_HUNT_ALTERNATIVES_CHECKED_ON = "2026-12-09"

export const PRODUCT_HUNT_ALTERNATIVE_GROUPS: ReadonlyArray<{
  id: RoundupGroupId
  title: string
  subtitle: string
}> = [
  {
    id: "launch-boards",
    title: "Launch boards",
    subtitle:
      "Daily and weekly upvote leaderboards where makers schedule a launch day or week alongside peers.",
  },
  {
    id: "pre-launch",
    title: "Pre-launch",
    subtitle:
      "Curated startup queues and early-adopter newsletters built for gathering waitlist signups before public launch.",
  },
  {
    id: "communities",
    title: "Communities",
    subtitle:
      "Discussion-first developer and founder communities where a good launch thread drives feedback and direct traffic.",
  },
  {
    id: "listings-traffic",
    title: "Listings that keep sending traffic",
    subtitle:
      "Longer launch windows and structured tech-stack or directory pages that keep referring visitors after launch week.",
  },
]

// All 13 launch platforms from /directories, matching their canonical slugs.
export const PRODUCT_HUNT_ALTERNATIVES_LIST: readonly ProductHuntAlternativeItem[] =
  [
    {
      directorySlug: "devhunt",
      group: "launch-boards",
      bestFor: "Developer tools targeting a developer-only audience",
      freeWait: "Pick an open week",
      cost: "Free; $49 paid launch",
      launchWindow: "One week",
      verdict:
        "Closest Product Hunt equivalent for dev tools: weekly cohorts, an active developer voter base, and a winner newsletter. Free listings are nofollow; paid launches ($49) get a permanent dofollow link.",
    },
    {
      directorySlug: "uneed",
      group: "launch-boards",
      bestFor: "Makers planning ahead for daily/weekly/monthly boards",
      freeWait: "Free line paused until Jan 1 (Pro excepted)",
      cost: "Free (paused); $19.99 / $39.99",
      launchWindow: "Launch day + rolling leaderboards",
      verdict:
        "Established maker leaderboard with a large newsletter. Its free line is paused until January 1 except for Pro members ($99/yr or $149 lifetime); Fast-track is $19.99 and Skip the line is $39.99.",
    },
    {
      directorySlug: "launchnests",
      group: "listings-traffic",
      bestFor: "Dev tools, APIs & SaaS wanting tech-stack discovery",
      freeWait: "Next open week (free slots weekly)",
      cost: `Free; ${PLANS[TIER.PREMIUM].price} / ${PLANS[TIER.PREMIUM_PLUS].price} one-time`,
      launchWindow: "One week + permanent stack pages",
      verdict:
        "Our own site, so weigh this accordingly. Every approved listing stays live with no vote minimum, free listings earn a dofollow link while the badge stays on your site, and products cross-link to the tools they are built with.",
    },
    {
      directorySlug: "betalist",
      group: "pre-launch",
      bestFor: "Pre-launch startups building an early-adopter waitlist",
      freeWait: "Paid only (refunded if declined)",
      cost: "Paid submission; boosts from $99/wk",
      launchWindow: "Curated daily feature (up to 2x)",
      verdict:
        "The longest-running pre-launch newsletter for early adopters. Submissions are paid (refunded if editors pass) and around 20 startups are featured each day.",
    },
    {
      directorySlug: "codehype",
      group: "launch-boards",
      bestFor: "AI tools and SaaS with a broad founder audience",
      freeWait: "14-day free queue (badge required)",
      cost: "Free (badge); $15 / $25 one-time",
      launchWindow: "One week",
      verdict:
        "Weekly launch board with a 14-day free queue when you embed its badge (re-checked every 3 days) and low one-time paid tiers ($15 Plus, $25 Pro) for permanent dofollow links.",
    },
    {
      directorySlug: "tinylaunch",
      group: "launch-boards",
      bestFor: "Indie apps chasing a top-3 badge or badge-verified backlink",
      freeWait: "Standard free queue",
      cost: "Free; $39 Premium",
      launchWindow: "Queue + leaderboard",
      verdict:
        "Offers a free standard queue where embedding the TinyLaunch badge or placing top 3 earns a dofollow backlink, plus a $39 Premium option to skip the queue.",
    },
    {
      directorySlug: "fazier",
      group: "launch-boards",
      bestFor: "Daily product launches with quick turnaround",
      freeWait: "Listed within 30 days (backlink required)",
      cost: "Free (backlink); $29 / $49 / $99",
      launchWindow: "Daily launch",
      verdict:
        "Daily launch board listing free products within 30 days when you link back to Fazier, with Lite ($29) and Premium ($49) tiers for faster review and permanent dofollow links.",
    },
    {
      directorySlug: "microlaunch",
      group: "listings-traffic",
      bestFor: "Startups wanting a 30-day launch window and extras",
      freeWait: "Paid launch plans shown ($39–$149)",
      cost: "$39 / $79 / $149 one-time",
      launchWindow: "30 days + monthly ranking",
      verdict:
        "Runs month-long launches instead of 24-hour sprints, pairing 30 days of visibility with bundled directory submissions and permanent product pages.",
    },
    {
      directorySlug: "smol-launch",
      group: "launch-boards",
      bestFor: "Small weekly cohorts with badge-verified slots",
      freeWait: "Weekly cohort (50 free + 50 badge slots)",
      cost: "Free; directory packs from $99",
      launchWindow: "One week",
      verdict:
        "Caps each week at 50 free and 50 badge-verified slots (requiring votes on 3 launches), and keeps verified free backlinks live while the badge stays on your site.",
    },
    {
      directorySlug: "openhunts",
      group: "launch-boards",
      bestFor: "Weekly Monday launches or low-cost skip-the-line",
      freeWait: "~60 weeks (or add badge to skip)",
      cost: "Free; $9.90 Premium",
      launchWindow: "One week (Monday start)",
      verdict:
        "Weekly Monday launch board with 20 free slots/week. The free queue runs long (~60 weeks), while adding its badge skips the line or $9.90 guarantees a dofollow link.",
    },
    {
      directorySlug: "noonlaunch",
      group: "launch-boards",
      bestFor: "Budget Monday launches aiming for top-3 weekly finish",
      freeWait: "Waits for next open slot",
      cost: "Free; $11 Premium / $49 Spotlight",
      launchWindow: "One week (Monday start)",
      verdict:
        "Monday-start weekly board where free listings are nofollow unless they finish top 3 for the week, and $11 Premium unlocks a dofollow link.",
    },
    {
      directorySlug: "peerpush",
      group: "launch-boards",
      bestFor: "Immediate paid launch visibility without waiting",
      freeWait: "Queued behind paid launches",
      cost: "Free; $45 Standard / $99–$229",
      launchWindow: "Queue-based launch",
      verdict:
        "Free submissions wait behind paid queues, while $45 Standard launches go live in under a minute with permanent listing links.",
    },
    {
      directorySlug: "launching-next",
      group: "pre-launch",
      bestFor: "Early-stage startups looking for fast daily directory review",
      freeWait: "Reviewed daily (free)",
      cost: "Free; $99 1-business-day upgrade",
      launchWindow: "Permanent startup profile",
      verdict:
        "Startup listing directory reviewing submissions daily for free, with a $99 expedited option for 1-business-day turnaround and early-stage discovery.",
    },
  ]

export const PRODUCT_HUNT_COMMUNITIES: readonly ProductHuntCommunityChannel[] = [
  {
    name: "Hacker News (Show HN)",
    url: "https://news.ycombinator.com/show",
    bestFor: "Developer tools, open-source projects, and technical SaaS",
    format: "Front-page discussion thread driven by technical depth and demos",
    linkPolicy: "Nofollow on post links; high direct referral traffic",
    internalGuideHref: ROUTES.GUIDE(GUIDE_SLUGS.SHOW_HN),
    internalGuideLabel: "How to post a Show HN →",
  },
  {
    name: "Reddit (r/SideProject, r/webdev, niche subs)",
    url: "https://www.reddit.com",
    bestFor: "Feedback threads, niche workflows, and early user interviews",
    format: "Community threads; self-promotion rules vary per subreddit",
    linkPolicy: "UGC/nofollow; high-intent referral traffic if thread lands",
    internalGuideHref: ROUTES.GUIDE_LAUNCH_DEVTOOLS,
    internalGuideLabel: "Where to launch developer tools →",
  },
  {
    name: "Indie Hackers",
    url: "https://www.indiehackers.com",
    bestFor: "Bootstrapped SaaS, transparent revenue stories, and peer feedback",
    format: "Milestone posts, product pages, and founder group discussions",
    linkPolicy: "Nofollow/UGC on community posts; strong founder reach",
  },
]

export const PRODUCT_HUNT_ALTERNATIVES_FAQS: readonly ComparisonFaqItem[] = [
  {
    question: "What are the best free Product Hunt alternatives in 2026?",
    answer:
      "For developer tools, DevHunt and LaunchNests run weekly launches for free. CodeHype, TinyLaunch, Fazier, Smol Launch, OpenHunts, Noonlaunch, PeerPush, and Launching Next also have free tiers, though several require a reciprocal badge or wait weeks in a queue. Uneed's free line is paused until January 1, 2027 (except for Uneed Pro members).",
  },
  {
    question:
      "Which Product Hunt alternatives give a dofollow backlink on a free launch?",
    answer:
      "In our weekly HTML checks of real listings, free dofollow paths fall into three groups: badge-verified (LaunchNests, CodeHype, TinyLaunch, Smol Launch), top-rank winners (Uneed at 20+ upvotes, OpenHunts and Noonlaunch in top 3), and always-free submissions (Launching Next). DevHunt, PeerPush, and Fazier reserve guaranteed dofollow links for paid tiers.",
  },
  {
    question: "How does LaunchNests' weekly machine link check work?",
    answer:
      "Once a week, our automated checker fetches a real sample listing page on each directory, follows redirects where needed, and inspects the HTML anchor tag and meta robots directives for nofollow, ugc, or sponsored attributes. Each directory review page shows both what the platform states and what our latest machine check actually observed.",
  },
  {
    question:
      "Should I launch on Product Hunt alternatives before or after Product Hunt?",
    answer:
      "Before and alongside it. Pre-launch queues like BetaList and Launching Next help validate positioning and build an early waitlist, while weekly boards like LaunchNests, DevHunt, and CodeHype give you permanent pages, tech-stack links, and early feedback before you coordinate a single-day Product Hunt push.",
  },
  {
    question:
      "Where is the head-to-head comparison between Product Hunt and LaunchNests?",
    answer:
      "Read our dedicated Product Hunt vs LaunchNests guide at /producthunt-alternative, which compares editorial featuring vs guaranteed weekly slots, 24-hour vs 7-day launch windows, and how to sequence both launches.",
  },
]

export interface ResolvedRoundupPlatform {
  item: ProductHuntAlternativeItem
  directory: LaunchDirectory
}

export const resolveProductHuntAlternatives = (): ResolvedRoundupPlatform[] =>
  PRODUCT_HUNT_ALTERNATIVES_LIST.flatMap((item) => {
    const directory = getLaunchDirectory(item.directorySlug)
    return directory ? [{ item, directory }] : []
  })
