import { GUIDE_SLUGS } from "@/constants/guides/slugs"
import { ROUTES } from "@/constants/routes"
import type { Guide } from "@/types/guides"

const YEAR = 2026

export const LAUNCH_DATA_TOTAL_LAUNCHES = 112

export const LAUNCH_DATA_GUIDE: Guide = {
  slug: GUIDE_SLUGS.LAUNCH_DATA,
  title: "Startup Launch Data: What 112 Launches Tell Us (Fall 2026)",
  metaTitle: "Startup Launch Data 2026: What 112 Launches Tell Us",
  description:
    "112 startup launches, Sep 28 – Dec 13, 2026: 36% were AI products, 46% freemium, and developer tools faced the least competition.",
  publishedOn: "2026-11-30",
  updatedOn: "2026-12-07",
  keywords: [
    "startup launch statistics",
    "product launch data",
    "ai startup launches 2026",
    "startup pricing models",
    "how many startups launch each week",
    "launch platform data",
  ],
  keyTakeaways: [
    "Makers launched 112 products on LaunchNests between September 28 and December 13, 2026 (112 launches, Sep 28 – Dec 13, 2026), with weekly volume rising from 1 to 25.",
    "36% of launches were AI products (40 of 112), and AI video was the largest single AI niche with 14 launches.",
    "Freemium was the most common pricing model at 46% (51), followed by free at 29% (32) and paid at 26% (29); 74% were free to try.",
    "Only 16 of the 112 launches (14%) were developer tools, so a developer tool launch competed with far fewer products in its category.",
  ],
  sections: [
    {
      heading: "What this data covers",
      body: `Every product a maker submitted and launched on LaunchNests in ISO weeks 40 to 50 of ${YEAR} (Sep 28 – Dec 13, 2026). The catalog of established tools we added ourselves, such as Docker, Stripe and Supabase, is left out, so these are only real launches by makers.

Each launch is tagged with a type (product or developer tool), a category and a pricing model when it is submitted. All numbers come from the public [weekly launch pages](${ROUTES.LAUNCH_WEEK(YEAR, 50)}), so you can check them yourself. Week 50 is counted as of December 7, the day its cohort went live.`,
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
| [50](${ROUTES.LAUNCH_WEEK(YEAR, 50)}) | Dec 7 – 13 | 25 |

Weeks 40 to 43 averaged about 3 launches a week; weeks 44 to 50 averaged ~14/week. Volume is uneven week to week (17 in week 45, 3 in week 47, 25 in week 50), so the size of the field you launch into depends heavily on the week you pick. Every cohort goes live together at the Monday 00:00 UTC rollover, which is why all 112 launches are dated on a Monday.`,
    },
    {
      heading: "36% of launches were AI products",
      body: `| Category | Launches | Share |
| --- | --- | --- |
| AI (general) | 19 | 17% |
| AI Video | 14 | 13% |
| Developer Tools | 13 | 12% |
| Productivity | 9 | 8% |
| SEO | 7 | 6% |
| AI Image | 6 | 5% |
| SaaS | 5 | 4% |
| Education | 5 | 4% |
| Directory | 5 | 4% |
| Other | 29 | 26% |

Counting every AI category (general, video, image and agents), 40 of 112 launches (36%) were AI products. AI video alone, mostly generators and face or avatar tools, had more launches than any non-AI category.

For a maker, that means "AI" no longer sets a launch apart. In a week where over a third of the field is AI, the tagline has to say what the product does and for whom.`,
    },
    {
      heading: "Freemium is the default pricing model",
      body: `| Pricing | Launches | Share |
| --- | --- | --- |
| Freemium | 51 | 46% |
| Free | 32 | 29% |
| Paid | 29 | 26% |

Nearly half of all launches offered a free tier with paid upgrades, and 74% (83 of 112) could be tried without paying. Developer tools were the exception: 9 of 16 (56%) launched as paid only, more than half.

No maker launch in this period was listed as open source. The open-source tools in our catalog are all established projects we added ourselves, which suggests open-source makers announce on GitHub, Hacker News and Reddit first rather than on launch platforms.`,
    },
    {
      heading: "Developer tools faced the least competition",
      body: `86% of launches (96 products) were end-user products; 14% (16 developer tools) were developer tools such as APIs, SDKs, CLIs and infrastructure. Spread over eleven weeks, that is fewer than two developer tool launches a week.

A developer tool launch therefore shared its category with one or two others, while an AI video product shared its week with several direct competitors. If you build for developers, a general launch platform is a less crowded place than its overall volume suggests. Pair it with the developer-focused channels in [where to launch developer tools](${ROUTES.GUIDE_LAUNCH_DEVTOOLS}) and a [Show HN post](${ROUTES.GUIDE(GUIDE_SLUGS.SHOW_HN)}).`,
    },
    {
      heading: "What to do with this",
      body: `- **Check the week before you pick a date.** Open the [current week](${ROUTES.LAUNCH_WEEK(YEAR, 50)}) and recent ones to see how many launches, and how many in your category, you would be up against.
- **Lead with the job, not the technology.** With 36% of launches tagged AI, say what the product does in the first five words.
- **Offer a free way in.** 74% of launches could be tried for free; a paid-only launch should say clearly why it is worth paying for on day one.
- **Developer tools: launch in more than one place.** The audience is smaller on general platforms, but so is the competition.

We will update this page as more weeks close. To be counted in the next update, [launch on LaunchNests](${ROUTES.SUBMIT}).`,
    },
  ],
  faqs: [
    {
      question: "How many startups launch on LaunchNests each week?",
      answer:
        "Between September 28 and December 13, 2026 (112 launches total), weekly launches ranged from 1 to 25. Weeks 44 to 50 averaged about 14 a week, up from about 3 a week in the four weeks before.",
    },
    {
      question: "What share of new startup launches are AI products?",
      answer:
        "36% of the 112 launches (40 of 112) in fall 2026 were in an AI category, with AI video the largest single AI niche at 14 launches.",
    },
    {
      question: "What pricing model do most new launches use?",
      answer:
        "Freemium, at 46% (51 of 112 launches). 29% (32) were free and 26% (29) were paid only; 74% could be tried for free. Developer tools leaned paid: 9 of 16 (56%) launched without a free tier.",
    },
    {
      question: "Is this data available to check?",
      answer:
        "Yes. Every launch counted here is listed on the public weekly launch pages, each with its type, category and pricing model.",
    },
  ],
  relatedLinks: [
    { label: "This week's launches", href: ROUTES.LAUNCH_WEEK(YEAR, 50) },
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
