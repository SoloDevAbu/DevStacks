import { PRICING } from "@/constants/plans"
import type { CuratedAlternatives } from "@/types/alternatives"

export const HEROKU_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "heroku",
  toolName: "Heroku",
  profile: {
    websiteUrl: "https://www.heroku.com",
    bestFor:
      "A git-push platform for running web apps and workers on managed dynos, with Postgres, Redis and add-ons.",
    license: "Commercial",
    pricing: PRICING.PAID,
    platforms: "Cloud",
  },
  intro:
    "Heroku made git-push deploys popular: buildpacks turn code into dynos, and add-ons provide Postgres, Redis and more. It has had no free dynos since November 2022, and in early 2026 Salesforce scaled back new Heroku development. Most teams moving off it want a similar developer experience at lower cost (Render, Railway), apps running close to users in many regions (Fly.io), container-based serverless on a big cloud (Google Cloud Run), or self-hosting on their own servers (Coolify).",
  stickWith: [
    "Your apps, pipelines and review apps already run smoothly on Heroku.",
    "You depend on Heroku add-ons or Salesforce integrations such as Heroku Connect.",
    "Moving databases and config would cost more than you would save.",
  ],
  switchWhen: [
    "You want a free tier or lower prices for small apps and side projects (Render, Railway).",
    "You need regions close to users worldwide or private networking between services (Fly.io).",
    "You want a platform with an active roadmap, or you want to own the servers (Cloud Run, Coolify).",
  ],
  factsCheckedOn: "2026-11-30",
  alternatives: [
    {
      name: "Render",
      websiteUrl: "https://render.com",
      bestFor:
        "Web services, workers, cron jobs and managed Postgres and Redis, with a Heroku-like workflow.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Containers, Managed services",
      tags: ["PaaS", "Managed Postgres"],
    },
    {
      name: "Railway",
      websiteUrl: "https://railway.com",
      bestFor:
        "Deploying services and databases together on a visual canvas with usage-based pricing.",
      license: "Commercial",
      pricing: PRICING.PAID,
      platforms: "Containers",
      tags: ["PaaS", "Usage-based"],
    },
    {
      name: "Fly.io",
      websiteUrl: "https://fly.io",
      bestFor:
        "Running full-stack apps as lightweight VMs in many regions, with private networking.",
      license: "Commercial",
      pricing: PRICING.PAID,
      platforms: "Containers, Multi-region",
      tags: ["Multi-region", "Containers"],
    },
    {
      name: "Google Cloud Run",
      websiteUrl: "https://cloud.google.com/run",
      bestFor:
        "Running containers that scale to zero on Google Cloud, billed per request and compute time.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Google Cloud",
      tags: ["Serverless containers", "Scale to zero"],
    },
    {
      name: "DigitalOcean App Platform",
      websiteUrl: "https://www.digitalocean.com/products/app-platform",
      bestFor:
        "A managed PaaS on DigitalOcean with buildpack and Dockerfile deploys and predictable pricing.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "DigitalOcean",
      tags: ["PaaS", "Predictable pricing"],
    },
    {
      name: "Coolify",
      websiteUrl: "https://coolify.io",
      bestFor:
        "An open-source, self-hostable PaaS for deploying apps and databases to your own servers.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Self-hosted",
      tags: ["Self-hosted", "PaaS"],
    },
  ],
}
