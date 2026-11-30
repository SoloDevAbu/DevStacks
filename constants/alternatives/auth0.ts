import { PRICING } from "@/constants/plans"
import type { CuratedAlternatives } from "@/types/alternatives"

export const AUTH0_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "auth0",
  toolName: "Auth0",
  profile: {
    websiteUrl: "https://auth0.com",
    bestFor:
      "Customer identity from Okta: hosted login, social sign-in, MFA and enterprise SSO, free up to 25,000 monthly active users.",
    license: "Commercial",
    pricing: PRICING.FREEMIUM,
    platforms: "Cloud",
  },
  intro:
    "Auth0 handles login, MFA, social connections and enterprise SSO through Universal Login and SDKs for most stacks. The free plan covers up to 25,000 monthly active users, but paid B2C and B2B plans are priced per MAU and enterprise features sit in higher tiers. Teams switch for prebuilt UI and simpler pricing for React and Next.js apps (Clerk), cheaper enterprise SSO for B2B SaaS (WorkOS), auth bundled with their database (Supabase, Firebase), or open-source, self-hosted identity (Keycloak, Better Auth).",
  stickWith: [
    "You need mature enterprise features such as SAML, SCIM, fine-grained authorization and Actions.",
    "Your security and compliance reviews already approved Auth0 or Okta.",
    "Your monthly active users fit the free plan or your negotiated contract.",
  ],
  switchWhen: [
    "Per-MAU pricing grows faster than revenue as your user base grows (Clerk, Supabase, Cognito).",
    "You sell to enterprises and mainly need SSO and directory sync (WorkOS).",
    "You want to self-host identity or keep auth inside your own codebase (Keycloak, Better Auth).",
  ],
  factsCheckedOn: "2026-11-30",
  alternatives: [
    {
      name: "Clerk",
      websiteUrl: "https://clerk.com",
      toolSlug: "clerk",
      bestFor:
        "Drop-in sign-in and user profile components with first-class Next.js and React support.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud",
      tags: ["Prebuilt UI", "Next.js"],
    },
    {
      name: "WorkOS",
      websiteUrl: "https://workos.com",
      bestFor:
        "Enterprise SSO, directory sync and AuthKit login for B2B SaaS, with a large free user allowance.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud",
      tags: ["B2B", "Enterprise SSO"],
    },
    {
      name: "Supabase Auth",
      websiteUrl: "https://supabase.com/auth",
      toolSlug: "supabase",
      bestFor:
        "Email, social and phone login tied to Postgres row-level security, as part of Supabase.",
      license: "Open Source",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud, Self-hosted",
      tags: ["Postgres", "Backend as a service"],
    },
    {
      name: "Firebase Authentication",
      websiteUrl: "https://firebase.google.com/products/auth",
      toolSlug: "firebase",
      bestFor:
        "Google-backed authentication with SDKs for web and mobile apps on Firebase.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Google Cloud",
      tags: ["Mobile", "Google Cloud"],
    },
    {
      name: "Amazon Cognito",
      websiteUrl: "https://aws.amazon.com/cognito",
      bestFor:
        "User pools and federated identity inside AWS, priced per monthly active user with a free tier.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "AWS",
      tags: ["AWS", "User pools"],
    },
    {
      name: "Keycloak",
      websiteUrl: "https://www.keycloak.org",
      bestFor:
        "An Apache-licensed, self-hosted identity server with SSO, OIDC, SAML and user federation.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Self-hosted",
      tags: ["Self-hosted", "SSO"],
    },
    {
      name: "Better Auth",
      websiteUrl: "https://www.better-auth.com",
      bestFor:
        "An MIT TypeScript auth library that stores users in your own database, with plugins for 2FA, organizations and SSO.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js, Bun, Edge",
      tags: ["Library", "TypeScript"],
    },
  ],
}
