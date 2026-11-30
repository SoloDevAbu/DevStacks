import { PRICING } from "@/constants/plans"
import type { CuratedAlternatives } from "@/types/alternatives"

export const SENTRY_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "sentry",
  toolName: "Sentry",
  profile: {
    websiteUrl: "https://sentry.io",
    bestFor:
      "Error tracking and performance monitoring with stack traces, releases, session replay and a free one-user Developer plan.",
    license: "Source Available",
    pricing: PRICING.FREEMIUM,
    platforms: "Cloud, Self-hosted",
  },
  intro:
    "Sentry groups errors into issues with stack traces, release health, tracing and session replay. Its code is published under the Functional Source License, and paid plans are billed by event volume. Alternatives are picked for a fully open-source server that accepts Sentry SDKs (GlitchTip), simpler error-only plans (Rollbar, Honeybadger, Bugsnag), or errors bundled with analytics or a wider observability platform (PostHog, Better Stack, Datadog).",
  stickWith: [
    "You rely on Sentry's SDK coverage across frontend, backend and mobile, plus tracing and replay.",
    "Release health, suspect commits and source maps are part of how you triage.",
    "Your error volume fits the plan you pay for, or you already run self-hosted Sentry.",
  ],
  switchWhen: [
    "You want an OSI open-source server that still accepts Sentry SDKs (GlitchTip).",
    "You only need error alerts and want a simpler plan with uptime checks included (Honeybadger, Rollbar).",
    "You want errors next to product analytics, logs or infrastructure metrics in one tool (PostHog, Better Stack, Datadog).",
  ],
  factsCheckedOn: "2026-11-30",
  alternatives: [
    {
      name: "GlitchTip",
      websiteUrl: "https://glitchtip.com",
      bestFor:
        "An open-source error tracker compatible with Sentry SDKs, free to self-host, with a small hosted free tier.",
      license: "Open Source",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud, Self-hosted",
      tags: ["Sentry SDK compatible", "Self-hosted"],
    },
    {
      name: "Rollbar",
      websiteUrl: "https://rollbar.com",
      bestFor:
        "Real-time error grouping and deploy tracking, with a free plan that includes a small session replay allowance.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud",
      tags: ["Error tracking", "Deploy tracking"],
    },
    {
      name: "Honeybadger",
      websiteUrl: "https://www.honeybadger.io",
      bestFor:
        "Error tracking with uptime checks, cron monitoring, logs and status pages, popular with Rails and small teams.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud",
      tags: ["Uptime", "Small teams"],
    },
    {
      name: "Bugsnag",
      websiteUrl: "https://www.bugsnag.com",
      bestFor:
        "Stability scores and error monitoring for mobile and web apps, from SmartBear.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud",
      tags: ["Mobile", "Stability score"],
    },
    {
      name: "PostHog",
      websiteUrl: "https://posthog.com",
      toolSlug: "posthog",
      bestFor:
        "Error tracking alongside product analytics, session replay and feature flags, with a monthly free allowance per product.",
      license: "Open Source",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud, Self-hosted",
      tags: ["Product analytics", "Session replay"],
    },
    {
      name: "Better Stack",
      websiteUrl: "https://betterstack.com",
      bestFor:
        "Error tracking that accepts Sentry SDKs, combined with logs, uptime monitoring and incident management.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud",
      tags: ["Logs", "Uptime"],
    },
    {
      name: "Datadog Error Tracking",
      websiteUrl: "https://www.datadoghq.com/product/error-tracking",
      toolSlug: "datadog",
      bestFor:
        "Error grouping tied to APM traces, logs and RUM for teams already on Datadog.",
      license: "Commercial",
      pricing: PRICING.PAID,
      platforms: "Cloud",
      tags: ["APM", "Observability"],
    },
  ],
}
