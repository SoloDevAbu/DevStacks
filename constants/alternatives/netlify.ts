import { PRICING } from "@/constants/plans"
import type { CuratedAlternatives } from "@/types/alternatives"

export const NETLIFY_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "netlify",
  toolName: "Netlify",
  profile: {
    websiteUrl: "https://www.netlify.com",
    bestFor:
      "Git-based frontend hosting with deploy previews, serverless and edge functions, forms and a credit-based free plan.",
    license: "Commercial",
    pricing: PRICING.FREEMIUM,
    platforms: "Cloud",
  },
  intro:
    "Netlify builds sites from Git and serves them from its CDN, with deploy previews, functions and built-in forms. Since September 2025 new accounts are on credit-based plans, where bandwidth, compute, requests and production deploys all draw from one monthly credit allowance. Teams switch for the deepest Next.js support (Vercel), cheaper bandwidth at scale (Cloudflare), long-running servers and databases next to the app (Render, Railway), or free static hosting tied to a repository (GitHub Pages).",
  stickWith: [
    "Deploy previews, forms and functions cover what your site needs.",
    "Your traffic fits the credits on your plan, or you are on a legacy plan you are happy with.",
    "Your team already relies on Netlify's build plugins and framework adapters.",
  ],
  switchWhen: [
    "You build on Next.js and want new features the day they ship (Vercel).",
    "Bandwidth or request credits grow faster than your budget (Cloudflare).",
    "You need background workers, cron jobs or a managed database beside the app (Render, Railway).",
  ],
  factsCheckedOn: "2026-11-30",
  alternatives: [
    {
      name: "Vercel",
      websiteUrl: "https://vercel.com",
      toolSlug: "vercel",
      bestFor:
        "Frontend cloud from the Next.js team, with preview deployments and the most complete Next.js support.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud",
      tags: ["Next.js", "Preview deployments"],
    },
    {
      name: "Cloudflare Workers & Pages",
      websiteUrl: "https://workers.cloudflare.com",
      toolSlug: "cloudflare",
      bestFor:
        "Edge hosting with a large free tier and unmetered bandwidth on static assets.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Edge",
      tags: ["Edge", "Low cost"],
    },
    {
      name: "Render",
      websiteUrl: "https://render.com",
      bestFor:
        "Static sites, web services, workers, cron jobs and managed Postgres on one platform.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Containers, Managed services",
      tags: ["PaaS", "Background workers"],
    },
    {
      name: "Railway",
      websiteUrl: "https://railway.com",
      bestFor:
        "Deploying apps and databases together with usage-based pricing.",
      license: "Commercial",
      pricing: PRICING.PAID,
      platforms: "Containers",
      tags: ["PaaS", "Usage-based"],
    },
    {
      name: "AWS Amplify Hosting",
      websiteUrl: "https://aws.amazon.com/amplify",
      bestFor:
        "Git-based hosting for web apps inside an AWS account, with SSR support.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "AWS",
      tags: ["AWS", "SSR"],
    },
    {
      name: "Firebase Hosting",
      websiteUrl: "https://firebase.google.com/products/hosting",
      toolSlug: "firebase",
      bestFor:
        "Fast static and dynamic hosting on Google's CDN for apps already using Firebase.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Google Cloud",
      tags: ["Firebase", "Google Cloud"],
    },
    {
      name: "GitHub Pages",
      websiteUrl: "https://pages.github.com",
      bestFor:
        "Free static hosting straight from a GitHub repository, for docs and simple sites.",
      license: "Commercial",
      pricing: PRICING.FREE,
      platforms: "GitHub",
      tags: ["Static sites", "Free"],
    },
  ],
}
