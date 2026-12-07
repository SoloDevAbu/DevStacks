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

// Code-level metadata and FAQ overrides so production serves exact answer-first snippets
// without waiting for a database re-seed.
export const TOOL_META_OVERRIDES: Readonly<
  Record<string, { metaDescription?: string }>
> = {
  postgresql: {
    metaDescription:
      "Yes. PostgreSQL is free and open source under the PostgreSQL License, including for commercial use. You only pay if you choose managed hosting. Alternatives inside.",
  },
  firebase: {
    metaDescription:
      "Yes. Firebase is free to start on its Spark plan with daily quotas, and its pay-as-you-go Blaze plan keeps the same no-cost tier before usage charges apply.",
  },
}

export const TOOL_FAQ_OVERRIDES: Readonly<
  Record<string, ReadonlyArray<{ question: string; answer: string }>>
> = {
  postgresql: [
    {
      question: "Is PostgreSQL open source?",
      answer:
        "Yes, under the PostgreSQL License (an MIT/BSD-style license).",
    },
  ],
}

export const getToolMetaOverride = (slug: string) =>
  Object.hasOwn(TOOL_META_OVERRIDES, slug)
    ? TOOL_META_OVERRIDES[slug]
    : undefined

export const getToolFaqOverrides = (slug: string) =>
  Object.hasOwn(TOOL_FAQ_OVERRIDES, slug) ? TOOL_FAQ_OVERRIDES[slug] : []
