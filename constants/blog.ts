export const BLOG_ARTICLE_LABEL = "AI-assisted launch profile"

// Body of the row inserted while a launch profile is being written. A post that still carries it
// never finished generating, so it is not live.
export const BLOG_PLACEHOLDER_CONTENT =
  "Generating technical architecture spotlight with AI..."

// Word counts promised on the pricing page. No import from constants/plans.ts here, so plan
// features can use these numbers without a cycle.
export const STORY_WORDS = {
  STANDARD: 800,
  IN_DEPTH: 1200,
} as const

// Cloudflare cancels work 30 seconds after the response is sent or the client disconnects, so a
// background run must give up early enough to still record its failure. An admin waits on an open
// request, which has no such limit.
export const STORY_TIME_BUDGET_MS = {
  BACKGROUND: 24_000,
  ADMIN: 90_000,
} as const

// Longer than any time budget: a story still "generating" after this was cut off and can be
// started again.
export const STORY_STUCK_AFTER_MS = 3 * 60_000

// Most urgent first: this is the order of the admin list. What goes live by itself on Monday comes
// before anything that can wait.
export const STORY_REVIEW_REASON = {
  UNAPPROVED: "unapproved",
  OLD_TEXT: "old_text",
  PLAN_ENDED: "plan_ended",
  NOT_STARTED: "not_started",
  STUCK: "stuck",
  FAILED: "failed",
  DRAFT: "draft",
  SHORT: "short",
} as const

export const STORY_SEEDED_ERROR =
  "LaunchNests added this listing itself, so it gets no launch story. It can have one once its company claims it."

export const STORY_QUOTATION_HINT =
  "Contains a quotation. We never interview makers, so check where it comes from before you publish it."

export type StoryReviewReason =
  (typeof STORY_REVIEW_REASON)[keyof typeof STORY_REVIEW_REASON]

export const STORY_REVIEW_LABEL: Record<
  StoryReviewReason,
  { label: string; hint: string }
> = {
  [STORY_REVIEW_REASON.UNAPPROVED]: {
    label: "Not approved and will go live",
    hint: "Goes live on its launch date although nobody approved it. Move it back to review to stop that.",
  },
  [STORY_REVIEW_REASON.OLD_TEXT]: {
    label: "Old text and will go live",
    hint: "The previous writer made this text and filled gaps with invented facts. Move it back to review, then regenerate it.",
  },
  [STORY_REVIEW_REASON.PLAN_ENDED]: {
    label: "No paid plan",
    hint: "This listing's plan no longer includes a story, for example after a refund. Move it back to review to take it down.",
  },
  [STORY_REVIEW_REASON.NOT_STARTED]: {
    label: "Not written",
    hint: "This paid listing has no story yet.",
  },
  [STORY_REVIEW_REASON.STUCK]: {
    label: "Cut off",
    hint: "Writing stopped before it finished. Start it again.",
  },
  [STORY_REVIEW_REASON.FAILED]: {
    label: "Failed",
    hint: "Writing failed. Start it again.",
  },
  [STORY_REVIEW_REASON.DRAFT]: {
    label: "In review",
    hint: "Not public. Read the preview, then publish or regenerate it.",
  },
  [STORY_REVIEW_REASON.SHORT]: {
    label: "Under minimum",
    hint: "Shorter than this plan promises. It stays as it is until you regenerate it.",
  },
}

// Stories come with paid plans, so their links to the maker's site are marked as sponsored. Stories
// created before this date keep the followed link they were bought with.
export const STORY_LINKS_SPONSORED_FROM = new Date("2027-01-04T00:00:00Z")
