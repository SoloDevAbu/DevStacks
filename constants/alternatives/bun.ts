import { PRICING } from "@/constants/plans"
import type { CuratedAlternatives } from "@/types/alternatives"

export const BUN_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "bun",
  toolName: "Bun",
  profile: {
    websiteUrl: "https://bun.com",
    bestFor:
      "An MIT JavaScript and TypeScript runtime with a built-in package manager, test runner and bundler, owned by Anthropic since December 2025.",
    license: "Open Source",
    pricing: PRICING.OPEN_SOURCE,
    platforms: "macOS, Linux, Windows",
  },
  intro:
    "Bun is one binary that runs JavaScript and TypeScript, installs npm packages, runs Jest-style tests and bundles code, with a focus on start-up speed and Node.js compatibility. Anthropic acquired it in December 2025 and it stays MIT-licensed. Teams choose differently for maximum compatibility and long-term support (Node.js), a permissions-based secure runtime (Deno), or by replacing only one part of Bun with a dedicated tool (pnpm, Vitest, esbuild, tsx).",
  stickWith: [
    "Fast installs, start-up and test runs noticeably speed up your local loop and CI.",
    "You want one tool instead of a separate runtime, package manager, test runner and bundler.",
    "Your dependencies run cleanly on Bun's Node.js compatibility layer.",
  ],
  switchWhen: [
    "You need LTS releases and the widest native addon and hosting support (Node.js).",
    "You want permission flags and a standard library with first-class TypeScript (Deno).",
    "You only want Bun's speed in one area: installs (pnpm), tests (Vitest) or bundling (esbuild).",
  ],
  factsCheckedOn: "2026-11-30",
  alternatives: [
    {
      name: "Node.js",
      websiteUrl: "https://nodejs.org",
      bestFor:
        "The standard server-side JavaScript runtime, with LTS releases, the npm ecosystem and support on every host.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "macOS, Linux, Windows",
      tags: ["LTS", "Ecosystem"],
    },
    {
      name: "Deno",
      websiteUrl: "https://deno.com",
      bestFor:
        "A secure-by-default runtime with permission flags, built-in TypeScript, formatter, linter and npm compatibility.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "macOS, Linux, Windows",
      tags: ["Permissions", "TypeScript"],
    },
    {
      name: "pnpm",
      websiteUrl: "https://pnpm.io",
      bestFor:
        "A fast, disk-efficient package manager with strict dependency resolution and workspace support.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Package manager", "Monorepo"],
    },
    {
      name: "Vitest",
      websiteUrl: "https://vitest.dev",
      bestFor:
        "A Vite-powered test runner with a Jest-compatible API, watch mode and browser mode.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Testing", "Vite"],
    },
    {
      name: "esbuild",
      websiteUrl: "https://esbuild.github.io",
      bestFor:
        "A fast Go bundler and TypeScript transpiler for libraries and build scripts.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js, Go",
      tags: ["Bundler", "Speed"],
    },
    {
      name: "tsx",
      websiteUrl: "https://tsx.is",
      bestFor:
        "Running TypeScript files directly on Node.js with no build step, for scripts and dev servers.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["TypeScript", "Scripts"],
    },
  ],
}
