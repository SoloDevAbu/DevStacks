import { PRICING } from "@/constants/plans"
import type { CuratedAlternatives } from "@/types/alternatives"

export const LINEAR_ALTERNATIVES: CuratedAlternatives = {
  toolSlug: "linear",
  toolName: "Linear",
  profile: {
    websiteUrl: "https://linear.app",
    bestFor:
      "A fast, keyboard-driven issue tracker for software teams, with cycles, projects and Git integrations. The free plan is capped at 250 open issues.",
    license: "Commercial",
    pricing: PRICING.FREEMIUM,
    platforms: "Web, macOS, Windows, iOS, Android",
  },
  intro:
    "Linear is an opinionated issue tracker built for speed, with cycles, triage, roadmaps and tight GitHub and GitLab sync. The free plan allows two teams and 250 non-archived issues. Teams move off it for deep workflow customization and enterprise controls (Jira), issues that live next to the code (GitHub), an open-source self-hosted tracker (Plane), or one workspace shared with non-engineering teams (Asana, ClickUp, Notion).",
  stickWith: [
    "Your engineers value speed, keyboard shortcuts and sensible defaults over configuration.",
    "Cycles, triage and Git-linked issues match how your team already works.",
    "You are under the free plan limits, or the per-seat price fits your team size.",
  ],
  switchWhen: [
    "You need custom workflows, fields and permissions across many teams (Jira).",
    "You want issues and boards in the same place as your code and pull requests (GitHub).",
    "You need to self-host or want an open-source tracker (Plane).",
  ],
  factsCheckedOn: "2026-11-30",
  alternatives: [
    {
      name: "Jira",
      websiteUrl: "https://www.atlassian.com/software/jira",
      toolSlug: "jira",
      bestFor:
        "Highly configurable issue tracking with custom workflows, fields and enterprise permissions across many teams.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud, Data Center",
      tags: ["Enterprise", "Custom workflows"],
    },
    {
      name: "GitHub Issues & Projects",
      websiteUrl: "https://github.com/features/issues",
      toolSlug: "github",
      bestFor:
        "Issues, sub-issues and project boards next to your repositories and pull requests, included with GitHub.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud, Enterprise Server",
      tags: ["Code-adjacent", "Included with GitHub"],
    },
    {
      name: "Plane",
      websiteUrl: "https://plane.so",
      bestFor:
        "An open-source project tracker with issues, cycles and modules, available as cloud or self-hosted.",
      license: "Open Source",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud, Self-hosted",
      tags: ["Self-hosted", "Open source"],
    },
    {
      name: "Shortcut",
      websiteUrl: "https://www.shortcut.com",
      bestFor:
        "Story-based project management for product and engineering teams, with iterations, epics and docs.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Cloud",
      tags: ["Stories", "Product teams"],
    },
    {
      name: "Asana",
      websiteUrl: "https://asana.com",
      bestFor:
        "Work management shared by engineering, marketing and operations, with timelines, portfolios and goals.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Web, Desktop, Mobile",
      tags: ["Cross-team", "Portfolios"],
    },
    {
      name: "ClickUp",
      websiteUrl: "https://clickup.com",
      bestFor:
        "An all-in-one workspace with tasks, docs, whiteboards and many views for mixed teams.",
      license: "Commercial",
      pricing: PRICING.FREEMIUM,
      platforms: "Web, Desktop, Mobile",
      tags: ["All-in-one", "Docs"],
    },
  ],
}
