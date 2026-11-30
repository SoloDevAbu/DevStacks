import { PRICING } from "@/constants/plans"
import type { CuratedAlternatives } from "@/types/alternatives"

export const TURBOREPO_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "turborepo",
  toolName: "Turborepo",
  profile: {
    websiteUrl: "https://turborepo.com",
    bestFor:
      "A fast task runner for JavaScript and TypeScript monorepos, with local and remote caching maintained by Vercel.",
    license: "Open Source",
    pricing: PRICING.OPEN_SOURCE,
    platforms: "Node.js, Rust CLI",
  },
  intro:
    "Turborepo runs package scripts across a JavaScript monorepo in dependency order and caches their outputs, locally or remotely through Vercel. Teams look elsewhere when they want code generators, module boundaries and affected-project detection built in (Nx), a polyglot toolchain manager (moon), strict publishing workflows (Rush, Lerna), or hermetic builds across many languages at very large scale (Bazel).",
  stickWith: [
    "Your monorepo is mostly JavaScript or TypeScript and package.json scripts already describe the work.",
    "You deploy on Vercel and want remote caching with no extra service to run.",
    "You want a small config file instead of a framework that owns your workspace.",
  ],
  switchWhen: [
    "You want generators, enforced module boundaries and a project graph UI (Nx).",
    "Your repo mixes Rust, Go, Python or other languages and you want one toolchain manager (moon, Bazel).",
    "You publish many npm packages and need versioning and change policies built in (Rush, Lerna).",
  ],
  factsCheckedOn: "2026-11-30",
  alternatives: [
    {
      name: "Nx",
      websiteUrl: "https://nx.dev",
      bestFor:
        "An MIT build system with a project graph, affected commands, generators and module boundary rules, plus the optional Nx Cloud for remote caching and distributed CI.",
      license: "Open Source",
      pricing: PRICING.FREEMIUM,
      platforms: "Node.js, Polyglot plugins",
      tags: ["Monorepo", "Distributed CI"],
    },
    {
      name: "moon",
      websiteUrl: "https://moonrepo.dev",
      bestFor:
        "A Rust-based monorepo task runner that also pins tool versions through proto, aimed at repos with more than one language.",
      license: "Open Source",
      pricing: PRICING.FREEMIUM,
      platforms: "Node.js, Rust, Go, Python",
      tags: ["Polyglot", "Toolchain"],
    },
    {
      name: "Lerna",
      websiteUrl: "https://lerna.js.org",
      bestFor:
        "Versioning and publishing many npm packages from one repo, now maintained by the Nx team and using Nx for task running.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Publishing", "Versioning"],
    },
    {
      name: "Rush",
      websiteUrl: "https://rushjs.io",
      bestFor:
        "Microsoft's monorepo manager for large TypeScript repos, with strict dependency policies, change files and incremental builds.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Enterprise", "Policies"],
    },
    {
      name: "Bazel",
      websiteUrl: "https://bazel.build",
      bestFor:
        "Google's hermetic, language-agnostic build system with remote execution, for very large multi-language codebases.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Java, C++, Go, Python, JavaScript",
      tags: ["Hermetic builds", "Remote execution"],
    },
    {
      name: "pnpm workspaces",
      websiteUrl: "https://pnpm.io/workspaces",
      bestFor:
        "Running scripts across workspace packages with pnpm's built-in filtering, for small monorepos that do not need a cache.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Package manager", "Lightweight"],
    },
  ],
}
