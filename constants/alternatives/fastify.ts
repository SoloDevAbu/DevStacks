import { PRICING } from "@/constants/plans"
import type { CuratedAlternatives } from "@/types/alternatives"

export const FASTIFY_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "fastify",
  toolName: "Fastify",
  profile: {
    websiteUrl: "https://fastify.dev",
    bestFor:
      "A fast, low-overhead Node.js web framework with JSON schema validation, serialization and encapsulated plugins.",
    license: "Open Source",
    pricing: PRICING.OPEN_SOURCE,
    platforms: "Node.js",
  },
  intro:
    "Fastify is a Node.js web framework built around low overhead, JSON schema validation and serialization, and an encapsulated plugin system. Teams look at alternatives when they want Express's vast middleware ecosystem, Web Standard APIs that run on Cloudflare Workers and Bun (Hono, Elysia), an opinionated modular TypeScript framework (NestJS), or a batteries-included backend (AdonisJS).",
  stickWith: [
    "You run on Node.js and want built-in JSON schema validation and fast serialization.",
    "You like encapsulated plugins and native Pino structured logging.",
    "You want strong TypeScript type providers without adopting decorators.",
  ],
  switchWhen: [
    "You deploy to Cloudflare Workers, Deno or edge runtimes using Web Standards (Hono).",
    "You want the largest legacy middleware ecosystem and simple unopinionated routing (Express).",
    "A larger team wants Angular-style modules, DI and decorators (NestJS) or a full-stack ORM/auth bundle (AdonisJS).",
  ],
  factsCheckedOn: "2026-12-07",
  alternatives: [
    {
      name: "Express",
      toolSlug: "express",
      websiteUrl: "https://expressjs.com",
      bestFor:
        "The most widely adopted minimal Node.js framework with routing and a massive middleware ecosystem.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Middleware", "Ecosystem"],
    },
    {
      name: "Hono",
      websiteUrl: "https://hono.dev",
      bestFor:
        "An ultrafast Web Standards framework running on Cloudflare Workers, Deno, Bun and Node.js.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Edge, Bun, Deno, Node.js",
      tags: ["Edge", "Web Standards"],
    },
    {
      name: "NestJS",
      websiteUrl: "https://nestjs.com",
      bestFor:
        "An opinionated TypeScript framework with modules and dependency injection, using Express or Fastify underneath.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["TypeScript", "Architecture"],
    },
    {
      name: "Koa",
      websiteUrl: "https://koajs.com",
      bestFor:
        "A minimalist Node.js framework from the original Express creators built around async middleware.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Minimal", "Async middleware"],
    },
    {
      name: "Elysia",
      websiteUrl: "https://elysiajs.com",
      bestFor:
        "A Bun-first TypeScript framework with end-to-end type safety and schema validation.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Bun, Node.js",
      tags: ["Bun", "Type safety"],
    },
    {
      name: "AdonisJS",
      websiteUrl: "https://adonisjs.com",
      bestFor:
        "A batteries-included TypeScript framework with ORM, authentication, validation and queues.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Full-stack", "Batteries included"],
    },
  ],
}
