import { PRICING } from "@/constants/plans"
import type { CuratedAlternatives } from "@/types/alternatives"

export const NEON_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "neon",
  toolName: "Neon",
  profile: {
    websiteUrl: "https://neon.com",
    bestFor:
      "Serverless Postgres with scale-to-zero compute and instant branching, part of Databricks since 2025.",
    license: "Open Source",
    pricing: PRICING.FREEMIUM,
    platforms: "Cloud",
  },
  intro:
    "Neon separates Postgres storage from compute, so databases scale to zero when idle and branch in seconds for previews and tests. It is billed per compute-hour and storage, and Databricks has owned it since 2025. Alternatives fit teams that want auth, storage and APIs around the database (Supabase), always-on clusters with predictable pricing (PlanetScale, AWS RDS), Postgres bundled with a data platform for Prisma users (Prisma Postgres), or plain PostgreSQL on their own servers.",
  stickWith: [
    "You want a branch per pull request or preview environment without copying data.",
    "Your workloads are spiky or idle often, so scale-to-zero saves real money.",
    "You only need Postgres and are happy to bring your own auth and storage.",
  ],
  switchWhen: [
    "You also want auth, storage, realtime and auto-generated APIs from one provider (Supabase).",
    "You run steady production traffic and prefer always-on nodes with fixed monthly pricing (PlanetScale, AWS RDS).",
    "You want full control of Postgres versions, extensions and data location (self-hosted PostgreSQL).",
  ],
  factsCheckedOn: "2026-11-30",
  alternatives: [
    {
      name: "Supabase",
      websiteUrl: "https://supabase.com",
      toolSlug: "supabase",
      bestFor:
        "Postgres with auth, storage, realtime, edge functions and generated APIs on one platform.",
      license: "Open Source",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud, Self-hosted",
      tags: ["Backend as a service", "Auth"],
    },
    {
      name: "PlanetScale",
      websiteUrl: "https://planetscale.com",
      bestFor:
        "Managed Postgres and MySQL on fast local NVMe storage, from $5 a month for a single-node Postgres database.",
      license: "Commercial",
      pricing: PRICING.PAID,
      platforms: "AWS, GCP",
      tags: ["Performance", "High availability"],
    },
    {
      name: "Prisma Postgres",
      websiteUrl: "https://www.prisma.io/postgres",
      bestFor:
        "Managed Postgres billed per operation, with a free tier and built-in connection pooling and caching for Prisma ORM users.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud",
      tags: ["Prisma ORM", "Usage-based"],
    },
    {
      name: "Amazon Aurora Serverless v2",
      websiteUrl: "https://aws.amazon.com/rds/aurora/serverless",
      bestFor:
        "Postgres-compatible Aurora that scales capacity automatically inside an AWS account.",
      license: "Commercial",
      pricing: PRICING.PAID,
      platforms: "AWS",
      tags: ["AWS", "Autoscaling"],
    },
    {
      name: "Render Postgres",
      websiteUrl: "https://render.com/docs/postgresql",
      bestFor:
        "Managed Postgres next to web services and workers on Render, with fixed instance pricing.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud",
      tags: ["PaaS", "Fixed pricing"],
    },
    {
      name: "PostgreSQL (self-hosted)",
      websiteUrl: "https://www.postgresql.org",
      toolSlug: "postgresql",
      bestFor:
        "Running open-source Postgres on your own servers or VMs, with full control of extensions and versions.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Linux, macOS, Windows",
      tags: ["Self-hosted", "Full control"],
    },
  ],
}
