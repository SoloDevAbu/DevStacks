import { SHOW_HN_GUIDE } from "@/constants/guides/show-hn"
import { SOLO_FOUNDER_LAUNCH_PLAN_GUIDE } from "@/constants/guides/solo-founder-launch-plan"
import { SUBMIT_STARTUP_GUIDE } from "@/constants/guides/submit-startup"
import { ROUTES } from "@/constants/routes"
import type { Guide } from "@/types/guides"

export interface ResourceLink {
  href: string
  title: string
  description: string
}

export const toGuideLink = ({ slug, title, description }: Guide): ResourceLink => ({
  href: ROUTES.GUIDE(slug),
  title,
  description,
})

// Hand-built guide pages that live at their own routes, listed on the guides hub next to the data-driven ones.
export const STANDALONE_GUIDE_LINKS: readonly ResourceLink[] = [
  {
    href: ROUTES.GUIDE_LAUNCH_DEVTOOLS,
    title: "Where to launch and submit a developer tool",
    description:
      "Places to submit a dev tool, with prices, free options and link checks.",
  },
  {
    href: ROUTES.GUIDE_SAAS_DIRECTORIES,
    title: "Free SaaS directories for backlinks",
    description:
      "Directories you can submit to for free, and the link each one gives.",
  },
  {
    href: ROUTES.GUIDE_AI_DIRECTORIES,
    title: "AI tool directories for backlinks in 2026",
    description:
      "Established AI tool directories checked directly from their official pricing and listing pages.",
  },
]

// The editorial pages that answer "where should I launch?". Each one links to the others, so a
// visitor or crawler landing on any of them can reach the whole set.
export const LAUNCH_RESOURCE_LINKS: readonly ResourceLink[] = [
  toGuideLink(SOLO_FOUNDER_LAUNCH_PLAN_GUIDE),
  ...STANDALONE_GUIDE_LINKS,
  toGuideLink(SUBMIT_STARTUP_GUIDE),
  toGuideLink(SHOW_HN_GUIDE),
  {
    href: ROUTES.DIRECTORIES,
    title: "Launch directory database",
    description:
      "Prices, review times and a weekly machine check of each directory's link.",
  },
  {
    href: ROUTES.DIRECTORIES_DOFOLLOW,
    title: "Dofollow launch directories",
    description:
      "Only the launch platforms and directories that gave a verified dofollow link.",
  },
  {
    href: ROUTES.DIRECTORIES_FREE_DOFOLLOW,
    title: "Free dofollow directories",
    description:
      "Verified dofollow directories with a free submission path (direct, badge, or top-rank).",
  },
  {
    href: ROUTES.DIRECTORIES_LINK_CHECK_REPORT,
    title: "Directory link check report",
    description:
      "Which launch directories gave a real listing a dofollow link in the latest check.",
  },
  {
    href: ROUTES.PRODUCTHUNT_ALTERNATIVES,
    title: "Product Hunt alternatives",
    description:
      "Other places to launch, compared on audience, cost and links.",
  },
  {
    href: ROUTES.PRODUCT_LAUNCH_PLATFORM,
    title: "Product launch platform",
    description: "How a weekly launch on LaunchNests works, start to finish.",
  },
  {
    href: ROUTES.PRICING,
    title: "LaunchNests pricing",
    description:
      "Free, Premium and Premium+ listings, and what each one includes.",
  },
]
