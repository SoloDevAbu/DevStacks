import { PRICING } from "@/constants/plans"
import { ROUTES } from "@/constants/routes"
import type { CuratedAlternatives } from "@/types/alternatives"

export const LOVABLE_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "lovable",
  toolName: "Lovable",
  profile: {
    websiteUrl: "https://lovable.dev",
    bestFor:
      "An AI app builder that turns prompts into full-stack React apps with a built-in backend, hosting and GitHub sync.",
    license: "Commercial",
    pricing: PRICING.FREEMIUM,
    platforms: "Web",
  },
  intro:
    "Lovable builds and hosts a working web app from a chat, priced by credits with a small daily allowance on the free plan. Alternatives differ in what they generate and where it runs: Bolt.new and Replit run a full dev environment in the browser, v0 focuses on Next.js UI for Vercel, Base44 hides the code behind a no-code builder, Dyad runs locally with your own API keys, and Cursor (now Grok Build) gives you full codebase control.",
  pricingTable: {
    title: "Lovable Alternatives Pricing, Code Export & Hosting",
    checkedLabel: "Checked Dec 7, 2026",
    columns: [
      { label: "Tool", minWidthClass: "min-w-36" },
      { label: "Free plan", minWidthClass: "min-w-44" },
      { label: "Pricing model", minWidthClass: "min-w-56" },
      { label: "Code export", minWidthClass: "min-w-44" },
      { label: "Where it hosts", minWidthClass: "min-w-44" },
    ],
    rows: [
      {
        name: "Lovable",
        isCurrent: true,
        cells: [
          "Yes ($0, 5 daily build credits up to 30/mo + 20 Cloud credits/mo)",
          "Credit-based (Pro & Business from 100 monthly credits)",
          "Git sync (GitHub/GitLab/Bitbucket) on Free; code download on Pro+",
          "Lovable Cloud (free hosting; custom domains on Pro+)",
        ],
      },
      {
        name: "Bolt.new",
        cells: [
          "Yes ($0)",
          "Token-based (Pro $25/mo for 10M tokens/mo)",
          "Code & GitHub export",
          "Bolt hosting (custom domains on Pro+)",
        ],
      },
      {
        name: "Replit",
        cells: [
          "Yes (Free Mode)",
          "Core $20/mo ($18/mo annual) with $20 model credits; Pro $100/mo ($90/mo annual)",
          "Workspace files / Git export",
          "Replit Cloud",
        ],
      },
      {
        name: "v0",
        cells: [
          "Yes ($0, 7 messages/day)",
          "Per-user credits (Plus $30/user/mo, Business $100/user/mo)",
          "GitHub sync (on Free)",
          "Vercel (one-click deploy)",
        ],
      },
      {
        name: "Base44",
        cells: [
          "Yes ($0, up to 5 apps)",
          "Message & integration credits (paid plans from $16/mo annual: Starter, Builder, Pro, Elite)",
          "In-app code edits (Starter+); GitHub integration gated to Builder+",
          "Base44 managed hosting (custom domains on Starter+)",
        ],
      },
      {
        name: "Dyad",
        cells: [
          "Yes (Free forever desktop app, BYO API key / local models)",
          "Free BYOK + optional Dyad Pro from $20/mo",
          "Local codebase & Git repo",
          "Self-hosted / deploy anywhere",
        ],
      },
      {
        name: "Cursor (now Grok Build)",
        cells: [
          "Yes ($0/mo, limited Grok Build agent requests)",
          "Shared Grok plans across grok.com & cursor.build: Plus $8/mo (Grok Chat, Grok Build, Grok API & X Premium checkmark — no Grok Bot, cloud agents or Origin hosting); Premium $30/mo (4x usage, Grok Bot, cloud agents, Origin hosting & higher X boost); Super $100/mo; Ultra $200/mo (third-party models billed separately)",
          "Local files & Git",
          "Deploy anywhere (Origin hosting on Premium+)",
        ],
      },
    ],
  },
  competitorVerdicts: {
    heading: "Lovable competitors",
    subtitle: "One-line verdict for each Lovable alternative.",
    items: [
      {
        name: "Bolt.new",
        verdict:
          "Best if you want a full browser Node.js environment (WebContainers) with token-based Pro pricing at $25/mo and GitHub export.",
      },
      {
        name: "Replit",
        verdict:
          "Best if you need multi-language backends, mobile apps, or full cloud hosting in one workspace starting at $20/mo ($18/mo annual).",
      },
      {
        name: "v0",
        verdict:
          "Best if you build with Next.js and shadcn/ui and want GitHub sync on free with one-click Vercel deploys.",
      },
      {
        name: "Base44",
        verdict:
          "Best if you want a managed no-code app builder from $16/mo annual, provided you do not need GitHub sync until the Builder tier.",
      },
      {
        name: "Dyad",
        verdict:
          "Best affordable and open-source choice: free local desktop builder using your own API keys or local models, with optional Pro from $20/mo.",
      },
      {
        name: "Cursor (now Grok Build)",
        verdict:
          "Best when you want full codebase control inside an AI code editor under shared Grok plans (Free $0, Plus $8/mo, Premium $30/mo with cloud agents and Origin hosting).",
      },
    ],
  },
  stickWith: [
    "You want a polished React app with auth and a database from a few prompts, without touching a terminal.",
    "You like editing visually and syncing the code to GitHub when a developer takes over.",
    "Credit-based pricing fits how often you iterate.",
  ],
  switchWhen: [
    "You need more than React web apps, such as other languages, mobile apps or long-running backends (Replit).",
    "You want generated code that deploys straight to Vercel with Next.js (v0).",
    "You want to run the builder locally, use your own model keys or avoid credits (Dyad).",
  ],
  factsCheckedOn: "2026-12-07",
  alternatives: [
    {
      name: "Bolt.new",
      websiteUrl: "https://bolt.new",
      bestFor:
        "StackBlitz's browser-based AI builder that runs a full Node.js environment with WebContainers.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Web",
      tags: ["Browser IDE", "Token pricing"],
    },
    {
      name: "Replit",
      websiteUrl: "https://replit.com",
      toolSlug: "replit",
      bestFor:
        "A cloud IDE with Replit Agent that builds, hosts and deploys apps in many languages.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Web, iOS, Android, macOS, Windows",
      tags: ["Cloud IDE", "Agent"],
    },
    {
      name: "v0",
      websiteUrl: "https://v0.app",
      bestFor:
        "Vercel's AI builder for Next.js and shadcn/ui apps, with one-click deploys to Vercel.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Web",
      tags: ["Next.js", "Vercel"],
    },
    {
      name: "Base44",
      websiteUrl: "https://base44.com",
      bestFor:
        "A no-code AI app builder owned by Wix, with built-in database, auth and hosting.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Web",
      tags: ["No-code", "Wix"],
    },
    {
      name: "Dyad",
      websiteUrl: "https://www.dyad.sh",
      bestFor:
        "A free, local desktop AI app builder that uses your own API keys or local models.",
      license: "Open Source",
      pricing: PRICING.FREEMIUM,
      platforms: "macOS, Windows",
      tags: ["Local-first", "Bring your own key"],
    },
    {
      name: "Cursor (now Grok Build)",
      websiteUrl: "https://cursor.com",
      toolSlug: "cursor",
      bestFor:
        "An AI code editor (transitioning to Grok Build on cursor.build & grok.com) for full codebase control.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "macOS, Windows, Linux",
      tags: ["AI editor", "For developers"],
    },
  ],
  closingCta: {
    heading: "Shipped something with Lovable?",
    description:
      "Put your live app in front of indie makers and developers, link the tools in your stack, and get indexed in LaunchNests' weekly launches.",
    buttonLabel: "Shipped something with Lovable? Launch it free on LaunchNests →",
    href: ROUTES.SUBMIT,
  },
}
