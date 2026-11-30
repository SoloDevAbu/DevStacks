import { GUIDE_SLUGS } from "@/constants/guides/slugs"
import { ROUTES } from "@/constants/routes"
import type { Guide } from "@/types/guides"

const YEAR = 2026

export const LAUNCH_DATA_GUIDE: Guide = {
  slug: GUIDE_SLUGS.LAUNCH_DATA,
  title: "Startup Launch Data: What 87 Launches Tell Us (Fall 2026)",
  metaTitle: "Startup Launch Data 2026: What 87 Launches Tell Us",
  description:
    "87 startup launches from September to November 2026: 40% were AI products, 46% freemium, and developer tools faced the least competition.",
  publishedOn: "2026-11-30",
  updatedOn: "2026-11-30",
  keywords: [
    "startup launch statistics",
    "product launch data",
    "ai startup launches 2026",
    "startup pricing models",
    "how many startups launch each week",
    "launch platform data",
  ],
  keyTakeaways: [
    "Makers launched 87 products on LaunchNests between September 28 and November 30, 2026, with weekly volume rising from 1 to 19.",
    "40% of launches were AI products, and AI video was the largest single niche with 13 launches.",
    "Freemium was the most common pricing model at 46%, followed by paid at 29% and free at 25%.",
    "Only 13 of the 87 launches were developer tools, so a developer tool launch competed with far fewer products in its category.",
  ],
  sections: [
    {
      heading: "What this data covers",
      body: `Every product a maker submitted and launched on LaunchNests in ISO weeks 40 to 49 of ${YEAR} (September 28 to November 30). The catalog of established tools we added ourselves, such as Docker, Stripe and Supabase, is left out, so these are only real launches by makers.

Each launch is tagged with a type (product or developer tool), a category and a pricing model when it is submitted. All numbers come from the public [weekly launch pages](${ROUTES.LAUNCH_WEEK(YEAR, 48)}), so you can check them yourself. Week 49 is counted as of November 30, the day its cohort went live.`,
    },
    {
      heading: "Launches per week",
      body: `| Week | Dates | Launches |
| --- | --- | --- |
| [40](${ROUTES.LAUNCH_WEEK(YEAR, 40)}) | Sep 28 – Oct 4 | 1 |
| [41](${ROUTES.LAUNCH_WEEK(YEAR, 41)}) | Oct 5 – 11 | 2 |
| [42](${ROUTES.LAUNCH_WEEK(YEAR, 42)}) | Oct 12 – 18 | 5 |
| [43](${ROUTES.LAUNCH_WEEK(YEAR, 43)}) | Oct 19 – 25 | 5 |
| [44](${ROUTES.LAUNCH_WEEK(YEAR, 44)}) | Oct 26 – Nov 1 | 12 |
| [45](${ROUTES.LAUNCH_WEEK(YEAR, 45)}) | Nov 2 – 8 | 17 |
| [46](${ROUTES.LAUNCH_WEEK(YEAR, 46)}) | Nov 9 – 15 | 11 |
| [47](${ROUTES.LAUNCH_WEEK(YEAR, 47)}) | Nov 16 – 22 | 3 |
| [48](${ROUTES.LAUNCH_WEEK(YEAR, 48)}) | Nov 23 – 29 | 12 |
| [49](${ROUTES.LAUNCH_WEEK(YEAR, 49)}) | Nov 30 – Dec 6 | 19 |

Weeks 40 to 43 averaged about 3 launches a week; weeks 44 to 49 averaged about 12. Volume is uneven week to week (17 in week 45, 3 in week 47), so the size of the field you launch into depends heavily on the week you pick. Every cohort goes live together at the Monday 00:00 UTC rollover, which is why all 87 launches are dated on a Monday.`,
    },
    {
      heading: "40% of launches were AI products",
      body: `| Category | Launches | Share |
| --- | --- | --- |
| AI (general) | 15 | 17% |
| AI Video | 13 | 15% |
| Developer Tools | 10 | 11% |
| Productivity | 7 | 8% |
| SEO | 6 | 7% |
| AI Image | 6 | 7% |
| Directory | 5 | 6% |
| SaaS | 4 | 5% |
| Other (17 categories) | 21 | 24% |

Counting every AI category (general, video, image and agents), 35 of 87 launches were AI products. AI video alone, mostly generators and face or avatar tools, had more launches than any non-AI category.

For a maker, that means "AI" no longer sets a launch apart. In a week where a third of the field is AI, the tagline has to say what the product does and for whom.`,
    },
    {
      heading: "Freemium is the default pricing model",
      body: `| Pricing | All launches | Products | Developer tools |
| --- | --- | --- | --- |
| Freemium | 40 (46%) | 36 | 4 |
| Paid | 25 (29%) | 18 | 7 |
| Free | 22 (25%) | 20 | 2 |

Nearly half of all launches offered a free tier with paid upgrades, and 71% could be tried without paying. Developer tools were the exception: 7 of 13 launched as paid only, more than half.

No maker launch in this period was listed as open source. The open-source tools in our catalog are all established projects we added ourselves, which suggests open-source makers announce on GitHub, Hacker News and Reddit first rather than on launch platforms.`,
    },
    {
      heading: "Developer tools faced the least competition",
      body: `85% of launches were end-user products; 15% (13 launches) were developer tools such as APIs, SDKs, CLIs and infrastructure. Spread over ten weeks, that is fewer than two developer tool launches a week.

A developer tool launch therefore shared its category with one or two others, while an AI video product shared its week with several direct competitors. If you build for developers, a general launch platform is a less crowded place than its overall volume suggests. Pair it with the developer-focused channels in [where to launch developer tools](${ROUTES.GUIDE_LAUNCH_DEVTOOLS}) and a [Show HN post](${ROUTES.GUIDE(GUIDE_SLUGS.SHOW_HN)}).`,
    },
    {
      heading: "What to do with this",
      body: `- **Check the week before you pick a date.** Open the [current week](${ROUTES.LAUNCH_WEEK(YEAR, 49)}) and recent ones to see how many launches, and how many in your category, you would be up against.
- **Lead with the job, not the technology.** With 40% of launches tagged AI, say what the product does in the first five words.
- **Offer a free way in.** 71% of launches could be tried for free; a paid-only launch should say clearly why it is worth paying for on day one.
- **Developer tools: launch in more than one place.** The audience is smaller on general platforms, but so is the competition.

We will update this page as more weeks close. To be counted in the next update, [launch on LaunchNests](${ROUTES.SUBMIT}).`,
    },
  ],
  faqs: [
    {
      question: "How many startups launch on LaunchNests each week?",
      answer:
        "Between September 28 and November 30, 2026, weekly launches ranged from 1 to 19. The six weeks from late October averaged about 12 a week, up from about 3 a week in the four weeks before.",
    },
    {
      question: "What share of new startup launches are AI products?",
      answer:
        "40% of the 87 launches in fall 2026 were in an AI category, with AI video the largest single niche at 13 launches.",
    },
    {
      question: "What pricing model do most new launches use?",
      answer:
        "Freemium, at 46% of launches. 29% were paid only and 25% were free. Developer tools leaned paid: 7 of 13 launched without a free tier.",
    },
    {
      question: "Is this data available to check?",
      answer:
        "Yes. Every launch counted here is listed on the public weekly launch pages, each with its type, category and pricing model.",
    },
  ],
  relatedLinks: [
    { label: "This week's launches", href: ROUTES.LAUNCH_WEEK(YEAR, 49) },
    {
      label: "Where to launch developer tools",
      href: ROUTES.GUIDE_LAUNCH_DEVTOOLS,
    },
    { label: "How to post a Show HN", href: ROUTES.GUIDE(GUIDE_SLUGS.SHOW_HN) },
    { label: "Product launch", href: ROUTES.GLOSSARY_TERM("product-launch") },
    {
      label: "Product Hunt alternatives",
      href: ROUTES.PRODUCTHUNT_ALTERNATIVES,
    },
  ],
}
