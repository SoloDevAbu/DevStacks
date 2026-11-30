import { PRICING } from "@/constants/plans"
import type { CuratedAlternatives } from "@/types/alternatives"

export const JEST_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "jest",
  toolName: "Jest",
  profile: {
    websiteUrl: "https://jestjs.io",
    bestFor:
      "An MIT JavaScript and TypeScript test framework with a built-in runner, mocking, snapshots and coverage.",
    license: "Open Source",
    pricing: PRICING.OPEN_SOURCE,
    platforms: "Node.js",
  },
  intro:
    "Jest bundles a test runner, assertions, mocking, snapshots and coverage, and was the default for React and Node.js projects for years. Jest 30 shipped in June 2025, but native ES modules and TypeScript still need extra configuration. Most teams that switch move to a faster runner that shares their Vite config (Vitest), to the runner built into their runtime (Node.js test runner, Bun), or to a modular setup they assemble themselves (Mocha).",
  stickWith: [
    "A large existing suite runs reliably on Jest and migration would not pay off.",
    "You depend on Jest-specific tooling such as custom environments or React Native presets.",
    "Your code is CommonJS or already transformed, so ESM support is not a problem.",
  ],
  switchWhen: [
    "You use Vite or native ES modules and want tests with no extra transform config (Vitest).",
    "Test start-up and watch mode feel slow on a large codebase (Vitest, Bun).",
    "You want zero dependencies and the runner built into your runtime (Node.js test runner, Bun).",
  ],
  factsCheckedOn: "2026-11-30",
  alternatives: [
    {
      name: "Vitest",
      websiteUrl: "https://vitest.dev",
      bestFor:
        "A Vite-powered test runner with a Jest-compatible API, native ESM and TypeScript, watch mode and browser mode.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Vite", "Jest-compatible"],
    },
    {
      name: "Node.js test runner",
      websiteUrl: "https://nodejs.org/api/test.html",
      bestFor:
        "The node:test module built into Node.js, with mocking, coverage and watch mode and no dependencies.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Built-in", "Zero dependencies"],
    },
    {
      name: "Bun test",
      websiteUrl: "https://bun.com/docs/cli/test",
      toolSlug: "bun",
      bestFor:
        "Bun's built-in, Jest-compatible test runner, known for very fast start-up.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Bun",
      tags: ["Speed", "Jest-compatible"],
    },
    {
      name: "Mocha",
      websiteUrl: "https://mochajs.org",
      bestFor:
        "A flexible, long-standing test runner you pair with your own assertion and mocking libraries.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js, Browser",
      tags: ["Modular", "Mature"],
    },
    {
      name: "Jasmine",
      websiteUrl: "https://jasmine.github.io",
      bestFor:
        "A behavior-driven test framework with built-in assertions and spies, common in Angular projects.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js, Browser",
      tags: ["BDD", "Angular"],
    },
    {
      name: "Playwright Test",
      websiteUrl: "https://playwright.dev/docs/test-components",
      toolSlug: "playwright",
      bestFor:
        "Component and end-to-end tests in real browsers, when you want UI tests rather than unit tests.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Browser", "Component testing"],
    },
  ],
}
