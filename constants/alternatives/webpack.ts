import { PRICING } from "@/constants/plans"
import type { CuratedAlternatives } from "@/types/alternatives"

export const WEBPACK_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "webpack",
  toolName: "Webpack",
  profile: {
    websiteUrl: "https://webpack.js.org",
    bestFor:
      "A highly configurable module bundler with the largest loader and plugin ecosystem and Module Federation.",
    license: "Open Source",
    pricing: PRICING.OPEN_SOURCE,
    platforms: "Node.js",
  },
  intro:
    "Webpack builds a dependency graph of every module and asset and turns it into optimized bundles through loaders and plugins. It powers many large production apps, but builds and dev-server start-up slow down as projects grow. Teams replace it with a faster webpack-compatible bundler (Rspack), a modern dev server and Rolldown-based builds (Vite), a framework's built-in bundler (Turbopack), or a minimal tool for libraries and scripts (esbuild, Rollup).",
  stickWith: [
    "Your build depends on webpack-only loaders, plugins or custom configuration.",
    "Module Federation is central to your micro-frontend setup and works today.",
    "Build times are acceptable and a migration would not pay back.",
  ],
  switchWhen: [
    "Builds are slow and you want most of your config and plugins to keep working (Rspack).",
    "You are starting fresh or modernizing an SPA and want fast hot reload (Vite).",
    "You only bundle a library or scripts and want a minimal, fast tool (esbuild, Rollup).",
  ],
  factsCheckedOn: "2026-11-30",
  alternatives: [
    {
      name: "Vite",
      websiteUrl: "https://vite.dev",
      toolSlug: "vite",
      bestFor:
        "A fast dev server and build tool that bundles production builds with Rolldown, the default for most new apps.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Dev server", "Rolldown"],
    },
    {
      name: "Rspack",
      websiteUrl: "https://rspack.rs",
      bestFor:
        "A Rust bundler that runs most webpack loaders and plugins, with Rsbuild on top for zero-config projects.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["webpack compatible", "Rust"],
    },
    {
      name: "Turbopack",
      websiteUrl: "https://nextjs.org/docs/app/api-reference/turbopack",
      bestFor:
        "Vercel's Rust bundler built into Next.js for development and production builds.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Next.js",
      tags: ["Next.js", "Rust"],
    },
    {
      name: "esbuild",
      websiteUrl: "https://esbuild.github.io",
      bestFor:
        "A very fast Go bundler and minifier for libraries, scripts and custom pipelines.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js, Go",
      tags: ["Speed", "Libraries"],
    },
    {
      name: "Rollup",
      websiteUrl: "https://rollupjs.org",
      bestFor:
        "An ES module bundler focused on clean, tree-shaken output for libraries.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Libraries", "Tree shaking"],
    },
    {
      name: "Parcel",
      websiteUrl: "https://parceljs.org",
      bestFor:
        "A zero-configuration bundler that handles HTML, CSS, images and JavaScript out of the box.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Zero config", "Multi-asset"],
    },
  ],
}
