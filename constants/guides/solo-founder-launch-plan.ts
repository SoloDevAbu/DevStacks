import { GUIDE_SLUGS } from "@/constants/guides/slugs"
import { LAUNCH_DATA_TOTAL_LAUNCHES } from "@/constants/guides/launch-data"
import { PROMOTED_PLACEMENT } from "@/constants/comparisons/launchnests"
import { PAID_WEEK_CHOICE, PLANS, TIER } from "@/constants/plans"
import { ROUTES } from "@/constants/routes"
import { CREATOR_SOCIALS, SITE_CONFIG } from "@/constants/site"
import type { Guide } from "@/types/guides"

const YEAR = 2026

export const SOLO_FOUNDER_LAUNCH_PLAN_GUIDE: Guide = {
  slug: GUIDE_SLUGS.SOLO_FOUNDER_LAUNCH_PLAN,
  title: `How to Launch a Product as a Solo Founder: A 4-Week Plan (${YEAR})`,
  metaTitle: "How to Launch a Product as a Solo Founder: 4-Week Plan",
  description:
    "A 4-week product launch plan for solo founders: positioning, Google and AI search setup, launch channels, launch week execution, and post-launch SEO.",
  publishedOn: "2026-12-05",
  updatedOn: "2026-12-09",
  keywords: [
    "product launch",
    "what is product launch",
    "what is product launching",
    "launch product",
    "solo founder product launch",
    "4 week product launch plan",
    "product launch checklist 2026",
  ],
  keyTakeaways: [
    "For a solo founder, a product launch is one prepared launch week — not a single big-bang day — designed to turn launch attention into lasting search traffic.",
    "Week -3 and Week -2 lock down positioning, pricing, server-rendered HTML, /llms.txt, and your Search Console sitemap before you ask anyone to visit.",
    "Week -1 lines up 3 to 5 fit launch platforms (checked for queue times and rel link attributes) and one reusable launch kit.",
    "Launch week stacks listings, Show HN, and your own channels together; Week +1 turns the spike into indexed pages, honest numbers, and landing-page FAQs.",
  ],
  sections: [
    {
      heading: "What a product launch is for a solo founder",
      body: `**Short answer:** a product launch is the short window where you put a new product in front of the people most likely to use it, all at once, on the channels they already read. For a solo founder that means one prepared week, not a big-bang day: a clear landing page, a handful of launch platforms, one honest post on your own channels, and a plan to turn the spike into search traffic you keep.

*Written by ${CREATOR_SOCIALS.name}, who runs ${SITE_CONFIG.name}. We're one of the platforms mentioned below, so weigh that accordingly.*`,
    },
    {
      heading: "Week -3: positioning and the page",
      body: `- **One sentence that says what it does and for whom.** Of the ${LAUNCH_DATA_TOTAL_LAUNCHES} products launched on ${SITE_CONFIG.name} between September 28 and December 13, ${YEAR}, 40 were AI products ([launch data](${ROUTES.GUIDE(GUIDE_SLUGS.LAUNCH_DATA)})). "AI-powered" no longer sets you apart. "Turns support emails into Jira tickets for 5-person teams" does.
- **A landing page that answers the first five questions:** what it is, who it's for, what it costs, how to start, and proof it works (screenshots or a 30-second demo).
- **Pick your pricing before launch day.** Launch traffic is the most curious traffic you'll get. Don't send it to "pricing coming soon".`,
    },
    {
      heading: "Week -2: make it findable (Google + AI)",
      body: `- **Server-render your key pages** so Google and AI crawlers see full HTML.
- **Add a title under ~60 characters** and a meta description that says the job your product does.
- **Add an \`/llms.txt\`** with what the product is, who it's for, and pricing ([what llms.txt is](${ROUTES.GUIDE(GUIDE_SLUGS.LLMS_TXT)}), [free generator](${ROUTES.FREE_TOOL("llms-txt-generator")})).
- **Submit your sitemap in Google Search Console** so launch-week links get crawled quickly.`,
    },
    {
      heading: "Week -1: line up your channels",
      body: `Pick 3 to 5 launch platforms that fit your product, not 50. Developer tools and SaaS have different best fits ([where to launch dev tools](${ROUTES.GUIDE_LAUNCH_DEVTOOLS}), [free SaaS directories](${ROUTES.GUIDE_SAAS_DIRECTORIES})). For each one, check:

- **When you'd actually go live.** Free queues can take weeks on some platforms ([directory database](${ROUTES.DIRECTORIES})).
- **What link you get.** Open a live listing, inspect the product link, and read its \`rel\` attribute. \`nofollow\`, \`ugc\`, or \`sponsored\` means no SEO value ([link check report](${ROUTES.DIRECTORIES_LINK_CHECK_REPORT})).
- **What it costs, and whether it renews.**

Write your launch copy once: tagline, a 2 to 3 sentence description, 3 to 5 screenshots, and a short maker comment about why you built it. Reuse it everywhere.`,
    },
    {
      heading: "Launch week: stack it",
      body: `Put everything in the same week: your launch platform listings, a [Show HN](${ROUTES.GUIDE(GUIDE_SLUGS.SHOW_HN)}) if it's technical, and one post on your own X/LinkedIn telling the real story (what you built, why, one screenshot). Then spend the week answering every comment yourself. Concentrating the launch means the comments, upvotes, and mentions land together, and you only run "launch mode" once.

Watch the size of the field. On ${SITE_CONFIG.name}, weekly launches ranged from 1 (week 40) to 25 (week 50) in fall ${YEAR} — swinging from 3 in week 47 to 25 in week 50 — so the week you pick changes how many products you share the page with.`,
    },
    {
      heading: "Week +1: turn the spike into search traffic",
      body: `- **Make sure every listing is indexed.** Search each platform's page for your product name on Google.
- **Put the best launch badge or "as seen on" link on your site** only where it's honest and useful.
- **Write one follow-up post with real numbers from launch week** (visits, sign-ups, what didn't work). Founders share honest numbers far more than announcements.
- **Turn the questions people asked in comments into FAQ entries** on your landing page. Those are the questions people type into Google and ChatGPT.`,
    },
    {
      heading: `How ${SITE_CONFIG.name} fits`,
      body: `${SITE_CONFIG.name} is a weekly launch directory for indie hackers, solo founders, and developer-tool makers. New launches go live together every Monday at 00:00 UTC.

- **${PLANS[TIER.FREE].name} (${PLANS[TIER.FREE].price}):** permanent listing, upvotes, launch analytics. The link is nofollow by default and dofollow while the ${SITE_CONFIG.name} badge is on your site.
- **${PLANS[TIER.PREMIUM].name}, ${PLANS[TIER.PREMIUM].price} ${PLANS[TIER.PREMIUM].period}:** choose ${PAID_WEEK_CHOICE}, verified badge, permanent dofollow backlink, an AI-written launch profile, and ${PROMOTED_PLACEMENT}.
- **${PLANS[TIER.PREMIUM_PLUS].name}, ${PLANS[TIER.PREMIUM_PLUS].price} ${PLANS[TIER.PREMIUM_PLUS].period}:** everything in ${PLANS[TIER.PREMIUM].name} with promoted listings shown before ${PLANS[TIER.PREMIUM].name} ones.

No subscriptions. [See pricing](${ROUTES.PRICING}) or [launch your product](${ROUTES.SUBMIT}).`,
    },
  ],
  faqs: [
    {
      question: "What is a product launch?",
      answer:
        "The planned moment you introduce a new product to its first audience, usually through launch platforms, communities, and your own channels in the same short window.",
    },
    {
      question: "How long should a solo founder prepare?",
      answer:
        "About three to four weeks is enough for the page, search basics, and launch copy. Longer prep often just delays feedback.",
    },
    {
      question: "Do I need Product Hunt?",
      answer:
        "No. It's one channel of many. Compare options on our Product Hunt alternatives page.",
    },
    {
      question: "Are launch directories worth it for SEO?",
      answer:
        "Only the ones that give an indexed page and a followed link. Check the rel attribute on a live listing before you pay.",
    },
  ],
  relatedLinks: [
    { label: "Product launch", href: ROUTES.GLOSSARY_TERM("product-launch") },
    {
      label: "Startup launch data (2026)",
      href: ROUTES.GUIDE(GUIDE_SLUGS.LAUNCH_DATA),
    },
    {
      label: "How to post a Show HN",
      href: ROUTES.GUIDE(GUIDE_SLUGS.SHOW_HN),
    },
    {
      label: "Product Hunt alternatives",
      href: ROUTES.PRODUCTHUNT_ALTERNATIVES,
    },
    {
      label: "Launch directory database",
      href: ROUTES.DIRECTORIES,
    },
    { label: "Pricing", href: ROUTES.PRICING },
    { label: "Launch your product", href: ROUTES.SUBMIT },
  ],
}
