import {
  BLOG_PLACEHOLDER_CONTENT,
  STORY_REVIEW_REASON,
  STORY_STUCK_AFTER_MS,
  STORY_WORDS,
  type StoryReviewReason,
} from "@/constants/blog"
import { TIER, isPaidTier, type PaidTier } from "@/constants/plans"
import type { Blog } from "@/db/schema"
import { isBlogLive } from "@/lib/catalog/visibility"
import { countWords } from "@/utils/blog/story-text"

export interface StorySection {
  heading: string
  guidance: string
}

export interface StorySpec {
  // What the model is asked for. It stops well short of it, so this is above what is promised.
  targetWords: number
  promisedWords: number
  // Below this a story waits for the owner instead of going live.
  minWords: number
  alwaysReview: boolean
  // How much of the product's own page the writer gets to read.
  pageTextChars: number
  sections: readonly StorySection[]
}

const LIMITS_SECTION: StorySection = {
  heading: "Limits to know about",
  guidance:
    "the limits, requirements and conditions the facts state, such as plan caps, a required account or variable coverage, and what each means in practice. About 80 words.",
}

export const STORY_SPEC: Record<PaidTier, StorySpec> = {
  [TIER.PREMIUM]: {
    targetWords: 1200,
    promisedWords: STORY_WORDS.STANDARD,
    minWords: 700,
    alwaysReview: false,
    pageTextChars: 8000,
    sections: [
      {
        heading: "What it is",
        guidance: "what the product does and for whom, in plain words. About 120 words.",
      },
      {
        heading: "The problem it addresses",
        guidance: "the specific friction the facts describe. About 150 words.",
      },
      {
        heading: "How it works",
        guidance: "what a user does and what happens, in order. About 250 words, in 2 or 3 paragraphs.",
      },
      {
        heading: "Main features",
        guidance:
          "the 3 to 5 most important features, each under its own ### heading with 70 to 90 words on what it does and when it helps.",
      },
      {
        heading: "Who it suits",
        guidance: "the users and situations the facts support. About 100 words.",
      },
      {
        heading: "Pricing and availability",
        guidance: "pricing model, plans and platforms exactly as given. About 80 words.",
      },
      LIMITS_SECTION,
    ],
  },
  [TIER.PREMIUM_PLUS]: {
    targetWords: 2000,
    promisedWords: STORY_WORDS.IN_DEPTH,
    minWords: STORY_WORDS.IN_DEPTH,
    alwaysReview: true,
    pageTextChars: 15000,
    sections: [
      {
        heading: "What it is",
        guidance:
          "what the product does, for whom, and what kind of tool it is. About 130 words.",
      },
      {
        heading: "The problem it addresses",
        guidance:
          "the specific friction the facts describe and how it shows up in daily work. About 180 words.",
      },
      {
        heading: "How it works",
        guidance:
          "the full path from first use to result, step by step, as far as the facts describe it. About 350 words, in 3 or 4 paragraphs.",
      },
      {
        heading: "Features in detail",
        guidance:
          "every substantial feature in the facts (5 to 8), each under its own ### heading with 90 to 130 words on what it does, how it is used and when it helps.",
      },
      {
        heading: "What it is built with",
        guidance:
          "only the technologies and integrations the facts name, and what each is used for if stated.",
      },
      {
        heading: "Who it suits, and who it may not",
        guidance:
          "each audience or use case in the facts with the feature that serves it. About 180 words.",
      },
      {
        heading: "Pricing and availability",
        guidance:
          "pricing model, every plan and limit given, and supported platforms. About 120 words.",
      },
      {
        heading: "Getting started",
        guidance: "the first steps the facts describe. About 80 words.",
      },
      LIMITS_SECTION,
    ],
  },
}

// A scheduled story turns public by itself when its launch date passes.
export const resolvePublicStatus = (
  launchDate: Date | null,
  now: Date = new Date()
): "scheduled" | "published" =>
  launchDate && launchDate > now ? "scheduled" : "published"

export const resolveStoryStatus = ({
  tier,
  words,
  launchDate,
  now,
}: {
  tier: string
  words: number
  launchDate: Date | null
  now?: Date
}): "draft" | "scheduled" | "published" => {
  // The plan can be refunded while the story is being written; nobody is owed that story.
  if (!isPaidTier(tier)) return "draft"
  const { alwaysReview, minWords } = STORY_SPEC[tier]
  return alwaysReview || words < minWords
    ? "draft"
    : resolvePublicStatus(launchDate, now)
}

export type StoryState = Pick<
  Blog,
  "status" | "generationStatus" | "content" | "publishedAt" | "updatedAt"
>

export const hasStoryText = ({ content }: Pick<Blog, "content">): boolean =>
  content !== BLOG_PLACEHOLDER_CONTENT

export const isBeingWritten = (
  { generationStatus, updatedAt }: StoryState,
  now: Date = new Date()
): boolean =>
  generationStatus === "generating" &&
  now.getTime() - updatedAt.getTime() < STORY_STUCK_AFTER_MS

// What an automatic trigger (approval, payment, upgrade) does with the story that already exists.
// `hold` keeps the text but takes it back to draft, because the plan now needs an approval.
export const resolveAutomaticStep = (
  story: StoryState,
  tier: PaidTier,
  isApproved: boolean,
  now: Date = new Date()
): "keep" | "write" | "hold" => {
  if (isBlogLive(story, now) || story.status === "archived") return "keep"
  if (story.generationStatus !== "completed") return "write"

  const { alwaysReview, minWords } = STORY_SPEC[tier]
  if (!alwaysReview || (isApproved && story.status !== "draft")) return "keep"
  if (countWords(story.content) < minWords) return "write"
  return story.status === "draft" ? "keep" : "hold"
}

export const getStoryReviewReason = (
  story: StoryState | null,
  tier: PaidTier,
  isApproved: boolean,
  now: Date = new Date()
): StoryReviewReason | null => {
  if (!story) return STORY_REVIEW_REASON.NOT_STARTED
  if (isBeingWritten(story, now)) return null
  if (story.generationStatus === "failed") return STORY_REVIEW_REASON.FAILED
  if (story.generationStatus !== "completed") return STORY_REVIEW_REASON.STUCK
  if (story.status === "draft") return STORY_REVIEW_REASON.DRAFT

  const { alwaysReview, minWords } = STORY_SPEC[tier]
  if (!alwaysReview || story.status === "archived") return null
  if (!isApproved && !isBlogLive(story, now)) return STORY_REVIEW_REASON.UNAPPROVED
  return countWords(story.content) < minWords ? STORY_REVIEW_REASON.SHORT : null
}
