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

export const TOOL_METADATA_OVERRIDES: Readonly<
  Record<string, { title: string; description: string }>
> = {
  firebase: {
    title: "Is Firebase Free? Spark Plan Limits, Blaze Pricing (2026)",
    description:
      "Yes. Firebase's Spark plan is free with usage limits; Blaze is pay-as-you-go. What's free, when you start paying, and free alternatives.",
  },
}
