import { PRICING } from "@/constants/plans"
import type { CuratedAlternatives } from "@/types/alternatives"

export const VITE_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "vite",
  toolName: "Vite",
  profile: {
    websiteUrl: "https://vite.dev",
    bestFor:
      "A frontend dev server and build tool with instant hot module replacement, bundling production builds with Rolldown since Vite 8.",
    license: "Open Source",
    pricing: PRICING.OPEN_SOURCE,
    platforms: "Node.js",
  },
  intro:
    "Vite serves native ES modules in development and, since Vite 8 in March 2026, builds for production with the Rust-based Rolldown bundler. It is the default for most new React, Vue, Svelte and Solid apps. Teams pick something else to keep a large webpack config working with faster builds (Rspack), to stay on webpack's plugin ecosystem (webpack), to get zero-config bundling (Parcel), or because a framework ships its own bundler (Turbopack in Next.js).",
  stickWith: [
    "You are starting a new single-page app or library and want the default most frameworks recommend.",
    "Fast hot reload and a simple config matter more than fine-grained bundling control.",
    "You use Vitest and want tests and builds to share one config.",
  ],
  switchWhen: [
    "You have a large webpack setup and want faster builds without rewriting loaders and plugins (Rspack).",
    "You need Module Federation or webpack-only plugins in production (webpack, Rspack).",
    "You are on Next.js, where Turbopack is the built-in bundler (Turbopack).",
  ],
  factsCheckedOn: "2026-11-30",
  alternatives: [
    {
      name: "Webpack",
      websiteUrl: "https://webpack.js.org",
      bestFor:
        "The long-standing configurable bundler with the largest loader and plugin ecosystem, including Module Federation.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Plugins", "Module Federation"],
    },
    {
      name: "Rspack",
      websiteUrl: "https://rspack.rs",
      bestFor:
        "A Rust bundler compatible with most webpack loaders and plugins, from ByteDance, with Rsbuild as its higher-level build tool.",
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
      name: "Parcel",
      websiteUrl: "https://parceljs.org",
      bestFor:
        "A zero-configuration bundler that handles HTML, CSS, images and JavaScript out of the box.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js",
      tags: ["Zero config", "Multi-asset"],
    },
    {
      name: "esbuild",
      websiteUrl: "https://esbuild.github.io",
      bestFor:
        "A very fast Go bundler and minifier for libraries, scripts and custom build pipelines.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Node.js, Go",
      tags: ["Libraries", "Speed"],
    },
    {
      name: "Bun",
      websiteUrl: "https://bun.com",
      toolSlug: "bun",
      bestFor:
        "A JavaScript runtime with a built-in bundler and HTML dev server, for small apps that want one tool.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "macOS, Linux, Windows",
      tags: ["All-in-one", "Runtime"],
    },
  ],
}
