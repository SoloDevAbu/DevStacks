import { PRICING } from "@/constants/plans"
import { ROUTES } from "@/constants/routes"
import type { CuratedAlternatives } from "@/types/alternatives"

export const POSTMAN_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "postman",
  toolName: "Postman",
  metaTitle: "Postman Alternatives (2026): 6 API Clients, 5 Free or Open Source",
  metaDescription:
    "Apps like Postman in 2026: Bruno, Hoppscotch, Insomnia, Thunder Client and 2 more, compared on price, offline use and where collections live.",
  profile: {
    websiteUrl: "https://www.postman.com",
    bestFor:
      "An API platform for sending requests, writing tests, sharing collections and mocking and monitoring APIs.",
    license: "Commercial",
    pricing: PRICING.FREEMIUM,
    platforms: "Windows, macOS, Linux, Web",
  },
  intro:
    "Postman is an API platform for designing, testing, documenting and monitoring APIs, with cloud workspaces for teams. Developers usually switch for an offline, git-friendly client (Bruno), an open-source web client (Hoppscotch), a lighter desktop app (Insomnia) or tooling that lives in the editor or terminal (Thunder Client, HTTPie, curl).",
  quickPick: {
    label: "Quick answer",
    lines: [
      "Best free alternative to Postman: Bruno for offline Git-repo workflows, or Hoppscotch for browser and self-hosted teams, because neither locks collections behind a paid cloud workspace.",
      "Bruno stores plain-text .bru files in your repository with no account required, while Hoppscotch gives you an open-source web and desktop client you can self-host.",
    ],
    links: [
      {
        label: "Compare Hoppscotch vs Postman →",
        href: ROUTES.COMPARE("hoppscotch-vs-postman"),
      },
    ],
  },
  pricingTable: {
    title: "Postman vs Alternatives: Price, Offline Use & Collection Storage",
    checkedLabel: "Checked Dec 8, 2026",
    columns: [
      { label: "Tool", minWidthClass: "min-w-36" },
      { label: "Price / Free plan", minWidthClass: "min-w-48" },
      { label: "Offline use", minWidthClass: "min-w-48" },
      { label: "Where collections live", minWidthClass: "min-w-52" },
    ],
    rows: [
      {
        name: "Postman",
        isCurrent: true,
        cells: [
          "Free ($0, 1 user); Solo $9/mo, Team $19/user/mo",
          "Limited (Lightweight API Client works locally; workspaces & sync need cloud)",
          "Postman Cloud workspaces (JSON export available)",
        ],
      },
      {
        name: "Bruno",
        cells: [
          "Free (open source); Pro from $6/user/mo (annual)",
          "Yes (100% offline-first, no account required)",
          "Local disk / Git repo (.bru and YAML plain-text files)",
        ],
      },
      {
        name: "Hoppscotch",
        cells: [
          "Free (open-source self-hosted & Cloud Free); Business from $6–$8/user/mo",
          "Yes (Desktop app & PWA work offline; team sync needs server)",
          "Browser/local storage, self-hosted server, or Hoppscotch Cloud",
        ],
      },
      {
        name: "Insomnia",
        cells: [
          "Free (Essentials, up to 3 Git users); Pro $12/user/mo",
          "Yes (Local Scratch Pad works without an account)",
          "Local Vault, Git Sync, or encrypted Cloud Sync",
        ],
      },
      {
        name: "Thunder Client",
        cells: [
          "Free (up to 50 reqs/collection); Starter $3/user/mo (annual)",
          "Yes (100% offline inside VS Code & JetBrains)",
          "Local extension storage or Git repo JSON files (Starter+)",
        ],
      },
      {
        name: "HTTPie",
        cells: [
          "Free (open-source CLI & Free desktop/web app)",
          "Yes (Desktop app works locally; CLI has --offline flag)",
          "Local machine / incognito mode, or HTTPie Cloud account",
        ],
      },
      {
        name: "curl",
        cells: [
          "Free (MIT-style open source)",
          "Yes (CLI runs locally)",
          "No built-in collections (shell scripts / plain files in Git)",
        ],
      },
    ],
  },
  stickWith: [
    "Your team shares collections, environments and mocks in Postman workspaces.",
    "You use its monitors, API governance or documentation publishing.",
    "Non-developers on your team test APIs through its UI.",
  ],
  switchWhen: [
    "You want collections stored as plain files in your git repo (Bruno).",
    "You need a free, open-source or self-hosted client (Hoppscotch, Insomnia).",
    "You prefer testing APIs from VS Code or the terminal (Thunder Client, HTTPie, curl).",
  ],
  factsCheckedOn: "2026-12-08",
  alternatives: [
    {
      name: "Bruno",
      websiteUrl: "https://www.usebruno.com",
      bestFor:
        "An offline API client that stores collections as plain-text files in your repo.",
      license: "Open Source",
      pricing: PRICING.FREEMIUM,
      platforms: "macOS, Windows, Linux",
      tags: ["Git-friendly", "Offline"],
    },
    {
      name: "Hoppscotch",
      websiteUrl: "https://hoppscotch.io",
      bestFor:
        "A fast, open-source API client in the browser, with a self-hosted option.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "Web, Desktop, Self-hosted",
      tags: ["Web client", "Self-hosted"],
    },
    {
      name: "Insomnia",
      websiteUrl: "https://insomnia.rest",
      bestFor:
        "A desktop client for REST, GraphQL, gRPC and WebSockets, with local or git storage.",
      license: "Open Source",
      pricing: PRICING.FREEMIUM,
      platforms: "macOS, Windows, Linux",
      tags: ["GraphQL", "gRPC"],
    },
    {
      name: "Thunder Client",
      websiteUrl: "https://www.thunderclient.com",
      bestFor: "A lightweight REST, GraphQL and gRPC client inside VS Code and JetBrains.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "VS Code, JetBrains",
      tags: ["VS Code", "Lightweight"],
    },
    {
      name: "HTTPie",
      websiteUrl: "https://httpie.io",
      bestFor:
        "A human-friendly HTTP client for the terminal, plus desktop and web apps.",
      license: "Open Source",
      pricing: PRICING.FREEMIUM,
      platforms: "CLI, Desktop, Web",
      tags: ["CLI", "Terminal"],
    },
    {
      name: "curl",
      websiteUrl: "https://curl.se",
      bestFor:
        "Scriptable HTTP requests from any shell or CI job, available almost everywhere.",
      license: "Open Source",
      pricing: PRICING.OPEN_SOURCE,
      platforms: "CLI",
      tags: ["CLI", "Scripting"],
    },
  ],
  extraFaqs: [
    {
      question: "What applications are like Postman?",
      answer:
        "Applications like Postman include Bruno (offline-first desktop client storing plain-text .bru files in Git), Hoppscotch (open-source web, desktop and self-hosted client), Insomnia (desktop client for REST, GraphQL and gRPC with local or Git storage), Thunder Client (IDE extension for VS Code and JetBrains), HTTPie (CLI and desktop/web app), and curl (terminal scripting).",
    },
    {
      question: "Is there a free alternative to Postman?",
      answer:
        "Yes. Bruno, Hoppscotch, Insomnia, HTTPie and curl are all free and open source for core API testing, and Thunder Client offers a free local tier (up to 50 requests per collection). Bruno is best if you want offline Git-backed collections without an account, while Hoppscotch is best for a browser-based or self-hosted workspace.",
    },
  ],
  relatedNote: {
    heading: "Hoppscotch vs Postman",
    body: "Looking for an open-source, browser-based or self-hosted replacement for Postman? Read our side-by-side breakdown comparing Hoppscotch and Postman on pricing, hosting, offline workflows and team sync.",
    links: [
      {
        label: "Compare Hoppscotch vs Postman →",
        href: ROUTES.COMPARE("hoppscotch-vs-postman"),
      },
    ],
  },
}
