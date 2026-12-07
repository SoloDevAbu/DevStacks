// Catalog tools people search as "is <tool> free" (measured volume, not guesses). Only these swap
// their title to the question; maker-submitted tools keep the name-and-tagline title people search.
export const IS_FREE_TITLE_TOOL_SLUGS: ReadonlySet<string> = new Set([
  "docker",
  "cursor",
  "postgresql",
  "github-copilot",
  "redis",
  "supabase",
  "vercel",
  "playwright",
  "nextjs",
  "stripe",
  "firebase",
])

// Code-level metadata overrides so production serves exact answer-first snippets
// without waiting for a database re-seed.
export const TOOL_METADATA_OVERRIDES: Readonly<
  Record<string, { title?: string; description?: string }>
> = {
  postgresql: {
    description:
      "Yes. PostgreSQL is free and open source under the PostgreSQL License, including for commercial use. You only pay if you choose managed hosting. Alternatives inside.",
  },
  firebase: {
    title: "Is Firebase Free? Spark Plan Limits, Blaze Pricing (2026)",
    description:
      "Yes. Firebase's Spark plan is free with usage limits; Blaze is pay-as-you-go. What's free, when you start paying, and free alternatives.",
  },
}

export const getToolMetadataOverride = (slug: string) =>
  Object.hasOwn(TOOL_METADATA_OVERRIDES, slug)
    ? TOOL_METADATA_OVERRIDES[slug]
    : undefined
