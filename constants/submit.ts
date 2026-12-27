import { Package, Wrench } from "lucide-react"
import { BADGE_CHECK } from "@/constants/badges"
import {
  BOOKING_CLOSES_AT,
  MAX_FREE_LAUNCHES_PER_WEEK,
  MAX_FREE_LAUNCHES_WAITING,
} from "@/constants/launches"
import { PAID_WEEK_CHOICE, PLANS, TIER } from "@/constants/plans"
import { ROUTES } from "@/constants/routes"
import { SITE_CONFIG } from "@/constants/site"

const PREMIUM_PLAN = PLANS[TIER.PREMIUM]
const PREMIUM_PLUS_PLAN = PLANS[TIER.PREMIUM_PLUS]

export interface LaunchTrackInfo {
  id: "product" | "tool"
  title: string
  shortTitle: string
  badge: string
  description: string
  forWhom: string
  icon: typeof Package
  accentColor: string
  keyFeatures: string[]
  fields: string[]
  seoBenefit: string
}

export interface SubmissionStep {
  step: number
  title: string
  description: string
}

export interface SubmissionFaq {
  question: string
  answer: string
}

export const LAUNCH_TRACKS: Record<"product" | "tool", LaunchTrackInfo> = {
  product: {
    id: "product",
    title: "Software Products & SaaS",
    shortTitle: "Launch a Product",
    badge: "SaaS & Applications",
    description:
      "For SaaS founders, indie hackers, and software makers building web apps, mobile apps, or digital platforms.",
    forWhom:
      "SaaS platforms, AI copilots, mobile apps (iOS & Android), browser extensions, web apps, and developer-built products.",
    icon: Package,
    accentColor: "border-blue-500/20 bg-blue-50/40 text-blue-700",
    keyFeatures: [
      "Connect with underlying tools via the 'Built With' tech-stack graph",
      "Showcase App Store, Google Play, and Chrome Web Store distribution links",
      "Architectural deep dive: problem statement, solution, and demo video",
      "Featured in This Week's Launches with community likes and feedback",
    ],
    fields: [
      "Product Name & Punchy Tagline",
      "Official Website URL & Pricing Model",
      "Built-With Tech Stack Dependencies",
      "App Store & Chrome Web Store Badges",
      "Architecture Deep Dive & Demo Video",
      "Screenshots & Media Gallery",
      "AEO, GEO & Machine AI Context",
    ],
    seoBenefit:
      "Gains permanent backlinks, cross-traffic from developer tool detail pages, and direct citation by AI search engines.",
  },
  tool: {
    id: "tool",
    title: "Developer Tools & APIs",
    shortTitle: "Launch a Dev Tool",
    badge: "APIs, SDKs & Infrastructure",
    description:
      "For devtools creators, open-source maintainers, and infrastructure builders creating foundational software for engineers.",
    forWhom:
      "APIs, SDKs, developer libraries, databases, DevOps tools, CLI utilities, and developer platforms.",
    icon: Wrench,
    accentColor: "border-indigo-500/20 bg-indigo-50/40 text-indigo-700",
    keyFeatures: [
      "Dedicated listing in the developer tools catalog categorized by engineering domain",
      "Highlight GitHub repository, documentation URL, and supported programming languages",
      "Automatic reverse discovery on every product profile that declares your tool in its stack",
      "Permanent inclusion in /llms.txt and machine-readable feeds for AI coding assistants",
    ],
    fields: [
      "Tool Name & Developer Tagline",
      "Official Website & Documentation URLs",
      "GitHub Repository & Open-Source Details",
      "Developer Category & Tech Taxonomy",
      "Supported Languages & Platforms",
      "Pricing Model (Free, Freemium, Paid, Open Source)",
      "Technical Problem & Solution Architecture",
    ],
    seoBenefit:
      "Indexes in developer infrastructure search rankings, generates developer mindshare, and feeds AI assistant recommendation engines.",
  },
}

export const SUBMISSION_STEPS: SubmissionStep[] = [
  {
    step: 1,
    title: "Choose product or developer tool",
    description:
      "Pick Product for an app or SaaS people use. Pick Developer Tool for something developers build with, such as an API, library or database.",
  },
  {
    step: 2,
    title: "Fill in the details",
    description:
      "Paste your website URL and AI Autofill drafts the name, tagline, description and links for you to check. You can also type everything yourself.",
  },
  {
    step: 3,
    title: "Add your tech stack, links and media",
    description:
      "For a product, list the tools it is built with. For a developer tool, add its docs and GitHub repository. Then add a logo, screenshots and a demo video.",
  },
  {
    step: 4,
    title: "Pick a launch week",
    description: `Sign in with Google and choose a week that still has a free slot. ${PREMIUM_PLAN.name} (${PREMIUM_PLAN.price} one-time) lets you choose ${PAID_WEEK_CHOICE}.`,
  },
  {
    step: 5,
    title: "We review it, then it launches",
    description:
      "Every submission is reviewed. Once approved, your listing is on the homepage for its launch week and stays on the site afterwards.",
  },
]

export const SUBMISSION_FAQS: SubmissionFaq[] = [
  {
    question: `Is it free to submit to ${SITE_CONFIG.name}?`,
    answer: `Yes. A free launch gets a full launch week and a permanent listing, and there are ${MAX_FREE_LAUNCHES_PER_WEEK} free slots a week. You can have ${MAX_FREE_LAUNCHES_WAITING} free launches waiting at a time. ${PREMIUM_PLAN.name} (${PREMIUM_PLAN.price}) and ${PREMIUM_PLUS_PLAN.name} (${PREMIUM_PLUS_PLAN.price}) are optional one-time upgrades.`,
  },
  {
    question: "Will I get a dofollow link to my site?",
    answer: `On a free listing the link is dofollow while the ${SITE_CONFIG.name} badge is live on your site, and nofollow without it. We re-check the badge every ${BADGE_CHECK.INTERVAL_DAYS} days. ${PREMIUM_PLAN.name} and ${PREMIUM_PLUS_PLAN.name} listings keep a dofollow link permanently, with no badge needed.`,
  },
  {
    question: `How do I submit my product or developer tool to ${SITE_CONFIG.name}?`,
    answer: `Go to ${SITE_CONFIG.url}${ROUTES.SUBMIT}, choose product or developer tool, and paste your website URL to autofill the form or type it in yourself. Then sign in with Google and pick a launch week. Booking for a week closes the ${BOOKING_CLOSES_AT} before it. We review every submission before it goes live.`,
  },
  {
    question: "Should I submit a product or a developer tool?",
    answer:
      "Submit a developer tool if other developers build with it, such as an API, library, SDK or database. Submit a product if people use it as finished software, such as a SaaS, mobile app or browser extension. Products list the tools they are built with, and each tool page shows the products that use it.",
  },
  {
    question: "How does AI Autofill work?",
    answer:
      "Enter your website's HTTPS address and select Autofill. It reads your public page and drafts the name, tagline, description, tech stack and links. You can change every field before you submit.",
  },
  {
    question: "How do launch weeks and voting work?",
    answer:
      "Your launch appears on the homepage during the week you pick, where people can vote and comment. During that week, paid launches are shown first with a Promoted label, then votes decide the order. Medals, weekly winners and badges are decided by community votes only, and no plan can buy them. Your listing stays up after the week ends, however many votes it gets.",
  },
  {
    question: "Can AI assistants find my listing?",
    answer:
      "Every listing is also published as plain Markdown and included in /llms.txt, so AI assistants and coding agents can read it. Whether a given assistant uses it is up to that assistant.",
  },
]

export const PENDING_PREMIUM_STORAGE_PREFIX = "launchnests_pending_premium_v1:"
export const SUBMIT_DRAFT_STORAGE_KEY = "launchnests_submit_draft_v1"
export const SUBMIT_DRAFT_TTL_MS = 24 * 60 * 60 * 1000
export const SUBMIT_MEDIA_DB_NAME = "launchnests_submit_media_v1"
export const SUBMIT_MEDIA_STORE_NAME = "files"

export const FREE_IMAGE_LIMIT = 1
export const PREMIUM_IMAGE_LIMIT = 3
