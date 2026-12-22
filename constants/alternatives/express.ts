import { PRICING } from "@/constants/plans"
import { ROUTES } from "@/constants/routes"
import type { CuratedAlternatives } from "@/types/alternatives"

export const EXPRESS_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "express",
  toolName: "Express",
  profile: {
    websiteUrl: "https://expressjs.com",
    bestFor:
      "A minimal, unopinionated Node.js web framework with routing and a huge middleware ecosystem.",
    license: "Open Source",
    pricing: PRICING.OPEN_SOURCE,
    platforms: "Node.js",
  },
  intro:
    "Express is the most widely used Node.js framework: a thin routing and middleware layer that leaves structure up to you. Express 5 added async error handling, but typing, validation and performance tuning are still left to add-ons. Teams pick something else for built-in schema validation and speed (Fastify), an opinionated, modular architecture for large TypeScript codebases (NestJS), Web Standard APIs that run on edge runtimes and Bun (Hono, Elysia), or a full-stack framework with an ORM and auth included (AdonisJS).",
  quickPick: {
    label: "Quick pick",
    lines: [
      "Speed: Fastify (JSON schema validation and higher throughput). Structure & TypeScript: NestJS (modules & DI) or AdonisJS (ORM & auth included).",
      "Edge & Bun: Hono (Cloudflare Workers, Deno, Bun, Node.js) or Elysia (Bun-first with end-to-end type safety).",
    ],
  },
  stickWith: [
    "You want the largest middleware ecosystem and the most tutorials and examples.",
    "Your service is small and a minimal framework keeps it simple.",
    "An existing Express codebase works and its middleware covers your needs.",
  ],
  switchWhen: [
    "You want JSON schema validation, typed routes and higher throughput (Fastify).",
    "A growing team needs modules, dependency injection and conventions (NestJS, AdonisJS).",
    "You deploy to Cloudflare Workers, Deno or Bun and want Web Standard APIs (Hono, Elysia).",
  ],
  factsCheckedOn: "2026-12-09",
  tableComparisonCallout: {
    label: "Express vs Hono",
    summary:
      "Express is Node.js-only with the largest middleware ecosystem; Hono uses Web Standard Request/Response APIs to run on Cloudflare Workers, Deno, Bun, and Node.js.",
    linkLabel: "Compare Express vs Hono →",
    href: ROUTES.COMPARE("express-vs-hono"),
  },
  alternatives: [
    {
      name: "Fastify",
      toolSlug: "fastify",
      websiteUrl: "https://fastify.dev",
      bestFor:
        "A fast Node.js framework with JSON schema validation, serialization and a plugin system.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Performance", "Schema validation"],
    },
    {
      name: "NestJS",
      websiteUrl: "https://nestjs.com",
      bestFor:
        "An opinionated TypeScript framework with modules, dependency injection and decorators, running on Express or Fastify.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["TypeScript", "Architecture"],
    },
    {
      name: "Hono",
      websiteUrl: "https://hono.dev",
      bestFor:
        "A small Web Standards framework that runs on Cloudflare Workers, Deno, Bun, Node.js and more.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Edge, Bun, Deno, Node.js",
      tags: ["Edge", "Web Standards"],
    },
    {
      name: "Koa",
      websiteUrl: "https://koajs.com",
      bestFor:
        "A minimal framework from the original Express team, built around async middleware.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Minimal", "Async middleware"],
    },
    {
      name: "AdonisJS",
      websiteUrl: "https://adonisjs.com",
      bestFor:
        "A full-stack TypeScript framework with an ORM, auth, validation and mailers included.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Full-stack", "Batteries included"],
    },
    {
      name: "Elysia",
      websiteUrl: "https://elysiajs.com",
      bestFor:
        "A Bun-first TypeScript framework with end-to-end type safety and validation.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Bun, Node.js",
      tags: ["Bun", "Type safety"],
    },
  ],
  relatedNote: {
    heading: "Fastify alternatives",
    body: "Looking specifically for alternatives to Fastify? While Fastify pairs high Node.js throughput with built-in JSON schema validation, teams often compare it against Express for middleware compatibility, Hono for Web Standards on edge runtimes, NestJS for modular TypeScript architecture, or Elysia on Bun.",
    links: [
      {
        label: "See all Fastify alternatives →",
        href: ROUTES.ALTERNATIVES("fastify"),
      },
      {
        label: "Compare Express vs Fastify →",
        href: ROUTES.COMPARE("express-vs-fastify"),
      },
    ],
  },
}
