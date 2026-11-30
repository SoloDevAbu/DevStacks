import { PRICING } from "@/constants/plans"
import type { CuratedAlternatives } from "@/types/alternatives"

export const POSTHOG_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "posthog",
  toolName: "PostHog",
  profile: {
    websiteUrl: "https://posthog.com",
    bestFor:
      "Product analytics, session replay, feature flags, experiments and error tracking in one platform, with a free monthly allowance for each product.",
    license: "Open Source",
    pricing: PRICING.FREEMIUM,
    platforms: "Cloud, Self-hosted",
  },
  intro:
    "PostHog bundles product analytics, web analytics, session replay, feature flags, A/B tests, surveys and error tracking, billed per product by usage. Analytics includes 1 million free events a month. People look elsewhere for deeper self-serve analysis for product and growth teams (Mixpanel, Amplitude), free marketing analytics tied to Google Ads (Google Analytics), or small, cookie-free page analytics (Plausible, Umami, Matomo).",
  stickWith: [
    "You want analytics, replay and feature flags in one SDK instead of three vendors.",
    "Engineers own analytics and like SQL access and usage-based pricing.",
    "Your volume fits the monthly free allowances, or you set billing limits per product.",
  ],
  switchWhen: [
    "Product managers need polished funnels, cohorts and retention reports with little setup (Mixpanel, Amplitude).",
    "You mainly need marketing and acquisition reporting tied to Google Ads (Google Analytics).",
    "You only want privacy-friendly pageview analytics without cookies or consent banners (Plausible, Umami).",
  ],
  factsCheckedOn: "2026-11-30",
  alternatives: [
    {
      name: "Mixpanel",
      websiteUrl: "https://mixpanel.com",
      bestFor:
        "Event-based product analytics with funnels, retention and cohorts, with a free plan for up to 1 million monthly events.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud",
      tags: ["Funnels", "Self-serve"],
    },
    {
      name: "Amplitude",
      websiteUrl: "https://amplitude.com",
      bestFor:
        "Digital analytics with behavioral cohorts, experiments and session replay, and a free tier for early-stage products.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud",
      tags: ["Growth", "Experiments"],
    },
    {
      name: "Google Analytics (GA4)",
      websiteUrl: "https://marketingplatform.google.com/about/analytics",
      bestFor:
        "Free website and app analytics with acquisition reports and Google Ads and BigQuery integration.",
      license: "Commercial",
      pricing: PRICING.FREE,
      platforms: "Cloud",
      tags: ["Marketing", "Google Ads"],
    },
    {
      name: "Plausible",
      websiteUrl: "https://plausible.io",
      bestFor:
        "Lightweight, cookie-free web analytics, as a paid cloud service or a self-hosted Community Edition.",
      license: "Open Source",
      pricing: PRICING.PAID,
      platforms: "Cloud, Self-hosted",
      tags: ["Privacy", "Lightweight"],
    },
    {
      name: "Umami",
      websiteUrl: "https://umami.is",
      bestFor:
        "Simple, privacy-focused web analytics that is MIT-licensed to self-host, with a hosted cloud option.",
      license: "Open Source",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud, Self-hosted",
      tags: ["Privacy", "Self-hosted"],
    },
    {
      name: "Matomo",
      websiteUrl: "https://matomo.org",
      bestFor:
        "A full Google Analytics replacement you can self-host for free, with full data ownership and a paid cloud.",
      license: "Open Source",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud, Self-hosted",
      tags: ["Data ownership", "GDPR"],
    },
  ],
}
