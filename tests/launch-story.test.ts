import test from "node:test"
import assert from "node:assert/strict"
import {
  BLOG_PLACEHOLDER_CONTENT,
  STORY_REVIEW_REASON,
  STORY_STUCK_AFTER_MS,
  STORY_TIME_BUDGET_MS,
  STORY_WORDS,
} from "@/constants/blog"
import { PAID_TIERS, TIER, type PaidTier } from "@/constants/plans"
import { parseStoryResponse } from "@/lib/ai/blog-generator"
import {
  buildStoryFacts,
  buildStoryPrompt,
  type LaunchItemData,
} from "@/lib/ai/story-prompt"
import {
  getStoryReviewReason,
  resolveAutomaticStep,
  resolveStoryStatus,
  STORY_SPEC,
  type StoryState,
} from "@/lib/ai/story-spec"
import { getBlogPreviewState } from "@/lib/blog/preview-state"
import { isBlogLive } from "@/lib/catalog/visibility"
import { generateBlogMarkdown } from "@/lib/seo/markdown-twins"
import {
  addToSections,
  countWords,
  getReadingMinutes,
  removeQuotations,
} from "@/utils/blog/story-text"

const NOW = new Date("2026-12-22T10:00:00Z")
const NEXT_WEEK = new Date("2026-12-28T00:00:00Z")
const LAST_WEEK = new Date("2026-12-14T00:00:00Z")

const words = (count: number) => Array(count).fill("word").join(" ")

const story = (overrides: Partial<StoryState> = {}): StoryState => ({
  status: "scheduled",
  generationStatus: "completed",
  content: words(800),
  publishedAt: NEXT_WEEK,
  updatedAt: LAST_WEEK,
  ...overrides,
})

const item: LaunchItemData = {
  itemType: "product",
  name: "Acme",
  tagline: "Ship faster",
  description: "Acme deploys apps.",
  websiteUrl: "https://acme.test",
}

test("countWords counts what a reader sees", () => {
  assert.equal(countWords(""), 0)
  assert.equal(countWords("One two three."), 3)
  assert.equal(countWords("## A heading\n\n- **bold** item\n- it's a well-known v2.5 tool"), 9)
  assert.equal(countWords("See [the docs](https://acme.test/a/b/c) now"), 4)
  assert.equal(countWords("Before\n\n```bash\nnpm install acme --save\n```\n\nafter"), 2)
  assert.equal(countWords("R&D costs"), 2)
})

test("reading time comes from the word count", () => {
  assert.equal(getReadingMinutes(0), 1)
  assert.equal(getReadingMinutes(800), 4)
  assert.equal(getReadingMinutes(1400), 7)
})

test("invented quotations are removed and ordinary quote marks stay", () => {
  assert.equal(
    removeQuotations('Intro.\n\n> "We love it so much" - Ana\n\nOutro.'),
    "Intro.\n\nOutro."
  )
  assert.equal(
    removeQuotations(
      'It runs locally. "We built this because deploys were slow," says the founder. It is free.'
    ),
    "It runs locally. It is free."
  )
  assert.equal(
    removeQuotations("The founder explains: “We wanted a tool that just works.”"),
    ""
  )
  assert.equal(
    removeQuotations('- Fast\n- "It saved me ten hours a week," said one user.\n- Free'),
    "- Fast\n- Free"
  )

  const untouched = [
    'Click "Create new project from template" to begin.',
    'The "Pro" plan, says the site, costs more.',
    '```\n> const a = "one two three four five six" // says hi\n```',
  ]
  untouched.forEach((text) => assert.equal(removeQuotations(text), text))
})

test("additions land at the end of the section they name", () => {
  const draft = "## What it is\n\nA tool.\n\n## Features\n\n### One\n\nFirst."
  assert.equal(
    addToSections(draft, [
      { heading: "## what it is", markdown: "## What it is\n\nIt is free." },
      { heading: "Features", markdown: "### Two\n\nSecond." },
      { heading: "Reviews", markdown: "Loved by all." },
    ]),
    "## What it is\n\nA tool.\n\nIt is free.\n\n## Features\n\n### One\n\nFirst.\n\n### Two\n\nSecond."
  )
  assert.equal(addToSections(draft, []), draft)
})

test("each paid plan has a length that matches what is promised", () => {
  const premium = STORY_SPEC[TIER.PREMIUM]
  const premiumPlus = STORY_SPEC[TIER.PREMIUM_PLUS]
  assert.equal(premium.promisedWords, STORY_WORDS.STANDARD)
  assert.ok(premium.minWords <= premium.promisedWords)
  assert.equal(premiumPlus.minWords, STORY_WORDS.IN_DEPTH)
  assert.equal(premium.alwaysReview, false)
  assert.equal(premiumPlus.alwaysReview, true)
  PAID_TIERS.forEach((tier) =>
    assert.ok(STORY_SPEC[tier].targetWords > STORY_SPEC[tier].promisedWords)
  )
})

test("draft rule: Premium+ always, Premium only when short", () => {
  const status = (tier: string, count: number, launchDate: Date | null) =>
    resolveStoryStatus({ tier, words: count, launchDate, now: NOW })
  const { minWords } = STORY_SPEC[TIER.PREMIUM]

  assert.equal(status(TIER.PREMIUM, minWords, NEXT_WEEK), "scheduled")
  assert.equal(status(TIER.PREMIUM, minWords, LAST_WEEK), "published")
  assert.equal(status(TIER.PREMIUM, minWords, null), "published")
  assert.equal(status(TIER.PREMIUM, minWords - 1, NEXT_WEEK), "draft")
  assert.equal(status(TIER.PREMIUM, minWords - 1, LAST_WEEK), "draft")
  assert.equal(status(TIER.PREMIUM_PLUS, 5000, NEXT_WEEK), "draft")
  assert.equal(status(TIER.PREMIUM_PLUS, 5000, LAST_WEEK), "draft")
  assert.equal(status(TIER.FREE, 5000, LAST_WEEK), "draft")
})

test("an automatic trigger never touches a public story", () => {
  const live = [
    story({ status: "published", publishedAt: LAST_WEEK }),
    story({ status: "scheduled", publishedAt: LAST_WEEK }),
    story({ status: "published", generationStatus: "failed" }),
  ]
  live.forEach((state) =>
    PAID_TIERS.forEach((tier) =>
      assert.equal(resolveAutomaticStep(state, tier, false, NOW), "keep")
    )
  )
})

test("an automatic trigger after an upgrade", () => {
  const step = (state: StoryState, tier: PaidTier, isApproved = false) =>
    resolveAutomaticStep(state, tier, isApproved, NOW)
  const long = words(STORY_WORDS.IN_DEPTH)

  assert.equal(step(story(), TIER.PREMIUM), "keep")
  assert.equal(step(story(), TIER.PREMIUM_PLUS), "write")
  assert.equal(step(story({ status: "draft" }), TIER.PREMIUM_PLUS), "write")
  assert.equal(step(story({ content: long }), TIER.PREMIUM_PLUS), "hold")
  assert.equal(step(story({ content: long, status: "draft" }), TIER.PREMIUM_PLUS), "keep")
  assert.equal(step(story(), TIER.PREMIUM_PLUS, true), "keep")
  assert.equal(step(story({ generationStatus: "failed" }), TIER.PREMIUM), "write")
  assert.equal(step(story({ status: "archived" }), TIER.PREMIUM_PLUS), "keep")
})

test("review reasons cover drafts, failures, cut-off runs and short Premium+ stories", () => {
  const reason = (state: StoryState | null, tier: PaidTier, isApproved = false) =>
    getStoryReviewReason(state, tier, isApproved, NOW)
  const { PREMIUM, PREMIUM_PLUS } = TIER
  const writing = (ageMs: number) =>
    story({
      generationStatus: "generating",
      updatedAt: new Date(NOW.getTime() - ageMs),
    })

  assert.equal(reason(null, PREMIUM), STORY_REVIEW_REASON.NOT_STARTED)
  assert.equal(reason(writing(1000), PREMIUM_PLUS), null)
  assert.equal(reason(writing(STORY_STUCK_AFTER_MS), PREMIUM), STORY_REVIEW_REASON.STUCK)
  assert.equal(
    reason(story({ generationStatus: "failed" }), PREMIUM),
    STORY_REVIEW_REASON.FAILED
  )
  assert.equal(reason(story({ status: "draft" }), PREMIUM), STORY_REVIEW_REASON.DRAFT)
  assert.equal(reason(story(), PREMIUM), null)
  assert.equal(reason(story(), PREMIUM_PLUS), STORY_REVIEW_REASON.UNAPPROVED)
  assert.equal(reason(story(), PREMIUM_PLUS, true), STORY_REVIEW_REASON.SHORT)
  assert.equal(
    reason(story({ status: "published", publishedAt: LAST_WEEK }), PREMIUM_PLUS),
    STORY_REVIEW_REASON.SHORT
  )
  assert.equal(
    reason(story({ content: words(STORY_WORDS.IN_DEPTH) }), PREMIUM_PLUS, true),
    null
  )
})

test("time limits leave room to record a failure and outlast every run", () => {
  assert.ok(STORY_TIME_BUDGET_MS.BACKGROUND <= 25_000)
  assert.ok(STORY_STUCK_AFTER_MS > STORY_TIME_BUDGET_MS.ADMIN)
})

test("missing facts are left out instead of replaced", () => {
  const facts = buildStoryFacts(item, null)
  assert.deepEqual(facts, {
    listing: {
      name: "Acme",
      tagline: "Ship faster",
      description: "Acme deploys apps.",
      website: "https://acme.test",
    },
  })
  const empty = buildStoryFacts(
    { ...item, problemStatement: "  ", platforms: [], pricing: null, faqs: [] },
    { title: "", description: "", text: "Deploys in one click" }
  )
  assert.deepEqual(empty, { ...facts, website: { text: "Deploys in one click" } })
})

test("the prompt follows the plan and carries no invented facts", () => {
  PAID_TIERS.forEach((tier) => {
    const spec = STORY_SPEC[tier]
    const prompt = buildStoryPrompt({ item, spec, page: null })
    assert.ok(prompt.includes(`about ${spec.targetWords} words`))
    spec.sections.forEach(({ heading }) => assert.ok(prompt.includes(`## ${heading}\n`)))
    ;[
      "High performance and developer focus",
      "Modern Web Stack",
      "streamlined workflows",
      "indie hackers",
      "Developer Tools & Software",
    ].forEach((filler) => assert.ok(!prompt.includes(filler), filler))
  })
})

test("a story without its required fields fails clearly", () => {
  const complete = {
    title: "Acme: Deploys",
    metaDescription: "d",
    excerpt: "e",
    verdictSummary: "v",
    contentMarkdown: "## What it is\n\nText",
  }
  const parsed = parseStoryResponse(JSON.stringify({ ...complete, pros: null }))
  assert.deepEqual([parsed.pros, parsed.cons, parsed.faqs], [[], [], []])

  assert.throws(
    () => parseStoryResponse(JSON.stringify({ ...complete, contentMarkdown: " ", verdictSummary: null })),
    /missing required fields: verdictSummary, contentMarkdown/
  )
  assert.throws(() => parseStoryResponse("[]"), /missing required fields/)
  assert.throws(() => parseStoryResponse('{"title": "cut o'), /not valid JSON/)
  assert.throws(() => parseStoryResponse(undefined), /empty story/)
})

test("a draft is private and shown as in review, even after its launch date", () => {
  const draft = story({ status: "draft", publishedAt: LAST_WEEK })
  assert.equal(isBlogLive(draft, NOW), false)
  assert.equal(getBlogPreviewState(draft, NOW), "review")
  assert.equal(getBlogPreviewState(story(), NOW), "scheduled")
  assert.equal(getBlogPreviewState(story({ publishedAt: LAST_WEEK }), NOW), null)
  assert.equal(
    getBlogPreviewState(
      story({ status: "published", content: BLOG_PLACEHOLDER_CONTENT }),
      NOW
    ),
    "review"
  )
})

test("the Markdown copy leaves out empty strengths and limits", () => {
  const base = { title: "T", slug: "t", content: "Body" }
  const none = generateBlogMarkdown({ ...base, pros: [], cons: [] })
  assert.ok(!none.includes("Key Strengths") && !none.includes("Tradeoffs"))
  const some = generateBlogMarkdown({ ...base, pros: ["Fast"], cons: [] })
  assert.ok(some.includes("### Key Strengths\n- Fast") && !some.includes("Tradeoffs"))
})
