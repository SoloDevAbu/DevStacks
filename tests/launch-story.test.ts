import test from "node:test"
import assert from "node:assert/strict"
import {
  BLOG_ARTICLE_LABEL,
  BLOG_PLACEHOLDER_CONTENT,
  STORY_REVIEW_REASON,
  STORY_STUCK_AFTER_MS,
  STORY_TIME_BUDGET_MS,
  STORY_WORDS,
} from "@/constants/blog"
import { PAID_TIERS, TIER, type PaidTier, type Tier } from "@/constants/plans"
import { SITE_CONFIG } from "@/constants/site"
import { parseStoryResponse } from "@/lib/ai/blog-generator"
import {
  buildStoryFacts,
  buildStoryPrompt,
  type LaunchItemData,
} from "@/lib/ai/story-prompt"
import {
  getStoryReviewReason,
  isApprovedForPlan,
  isOldText,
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
  hasLongQuotation,
  removeQuotations,
} from "@/utils/blog/story-text"

const NOW = new Date("2026-12-22T10:00:00Z")
const NEXT_WEEK = new Date("2026-12-28T00:00:00Z")
const LAST_WEEK = new Date("2026-12-14T00:00:00Z")

const words = (count: number) => Array(count).fill("word").join(" ")

// "What it is" is a heading of the current writer and counts as three words.
const written = (count: number) => `## What it is\n\n${words(count - 3)}`

const story = (overrides: Partial<StoryState> = {}): StoryState => ({
  status: "scheduled",
  generationStatus: "completed",
  content: written(800),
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

test("a testimonial credited with a dash and a name is removed", () => {
  const testimonials = [
    '"It saved our team ten hours every week." — Jane Doe',
    '"It saved our team ten hours every week" - Jane Doe, CTO at Foo',
    "“It saved our team ten hours every week.” – *Jane*",
    "«It saved our team ten hours every week» (Jane Doe)",
    "'It saved our team ten hours every week.' — Jane Doe",
    "&quot;It saved our team ten hours every week.&quot; — Jane Doe",
    '"It saved our team ten hours every week."\n— Jane Doe, CTO',
    '"It saved our team ten hours every week."\n\n-- Jane Doe',
    "It saved our team ten hours every week. — Jane Doe, CTO",
    "*It saved our team ten hours every week.* — Jane Doe",
  ]
  testimonials.forEach((text) => {
    assert.equal(removeQuotations(text), "", text)
    assert.equal(removeQuotations(`Before.\n\n${text}\n\nAfter.`), "Before.\n\nAfter.", text)
  })

  const untouched = [
    "It runs locally — Docker is optional.",
    "- Fast\n- Free",
    "The users' data stays on the team's own server.",
    "Plans: Free, Pro — Enterprise on request.",
  ]
  untouched.forEach((text) => assert.equal(removeQuotations(text), text))
})

test("a testimonial with the name before, below or after a comma is removed", () => {
  const testimonials = [
    'Jane Doe, Head of Growth: "We cut support time by half"',
    'Jane Doe (VP Engineering, Acme): "We cut support time by half"',
    'Jane Doe, Senior Engineer at Acme: "We cut support time by half"',
    '**Jane Doe, CTO at Acme:** "It saves us hours every single week."',
    '**Jane Doe**, CTO: “It saves hours every single week.”',
    '- Jane Doe, founder of Acme: "It saves hours every single week."',
    '"We cut support time by half," Jane Doe, CTO at Acme',
    '"We cut support time by half", Jane Doe, Co-Founder of Acme.',
    '"We cut support time by half."\n\n- Jane Doe, CTO',
    '"We cut support time by half."\n**Jane Doe**, CTO',
    '**Jane Doe**, CTO at Acme\n\n"It saves hours every single week."',
  ]
  testimonials.forEach((text) => {
    assert.equal(removeQuotations(text), "", text)
    assert.equal(removeQuotations(`Before.\n\n${text}\n\nAfter.`), "Before.\n\nAfter.", text)
  })
})

const TEXTS = {
  title: "Acme",
  metaTitle: "Acme",
  metaDescription: "Acme deploys apps.",
  excerpt: "Acme deploys apps.",
  verdictSummary: null,
  content: "Acme deploys apps.",
  pros: [],
  cons: [],
  faqs: [],
}

test("a quotation next to a name without a job stays, and is noticed for review", () => {
  const kept = [
    '- **Sales Analysis:** "Which of our top customers churned last month?"',
    '**Natural Language Search:** "Where did we store our signed contract?"',
    'Error Messages: "We could not process your payment"',
    'Free Plan, one user: "Three projects and basic export options"',
    'Shared Inbox, every customer: "Where did our last order go?"',
    'Sales Pipeline (new lead): "Which of our deals closed today?"',
    'Public Docs, developer tools: "How do we rotate our keys?"',
    '### Smart Search\n\n"Where did we put our contract?"\n\nThe search reads every document.',
    '"See what our team is working on"\n\n### Shared Calendar\n\nIt syncs both ways.',
    '"See what our team is working on"\n\n- Shared calendar\n- Team chat',
    'Jane Doe from Acme: "We cut support time by half"',
    '"We cut support time by half", Jane Doe, Acme.',
    '"We cut support time by half."\n\nJane Doe',
    '"We cut support time by half."\n\n- Jane Doe',
    '"We cut `deploy` by half," Jane Doe',
  ]
  kept.forEach((text) => {
    assert.equal(removeQuotations(text), text)
    assert.equal(hasLongQuotation({ ...TEXTS, content: text }), true, text)
  })
})

test("quoted product terms next to capitalised names stay", () => {
  const untouched = [
    'Command Palette: "Open a project from a template"',
    'Press "Save", Settings, then "Deploy".',
    'The "Quick Start" guide, GitHub Actions and Docker are covered.',
    '**Slash Commands:** "/deploy" and "/status" run from chat.',
    'Status Page: "All systems up"',
    '## Project Templates\n\n"Blank project with a sample database"',
    'It ships three presets: "Fast", "Balanced" and "Careful".',
    'The import wizard shows "Choose a file from your computer", Google Drive or Dropbox.',
  ]
  untouched.forEach((text) => assert.equal(removeQuotations(text), text))
})

test("a quotation left in any field is noticed", () => {
  const quote = 'It opens with "a sentence that someone may have said about the product".'
  const clean = {
    ...TEXTS,
    content: 'Click "Create new project".\n\n```json\n{"a": "one two three four five six seven eight"}\n```',
  }
  assert.equal(hasLongQuotation(clean), false)
  const fields = [
    { content: quote },
    { content: 'Someone wrote "it cut our work by half" once.' },
    { content: 'It opens with "a sentence that\nwraps over lines".' },
    { content: "> Loved it" },
    { title: quote },
    { metaTitle: quote },
    { excerpt: quote },
    { verdictSummary: quote },
    { metaDescription: quote },
    { pros: ["Fast", quote] },
    { cons: [quote] },
    { faqs: [{ question: "Is it good?", answer: quote }] },
  ]
  fields.forEach((field) =>
    assert.equal(hasLongQuotation({ ...clean, ...field }), true, JSON.stringify(field))
  )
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
  const status = (
    tier: string,
    count: number,
    launchDate: Date | null,
    problem: { hasQuotation?: boolean; isListingRemoved?: boolean } = {}
  ) =>
    resolveStoryStatus({
      tier,
      words: count,
      launchDate,
      hasQuotation: false,
      isListingRemoved: false,
      now: NOW,
      ...problem,
    })
  const { minWords } = STORY_SPEC[TIER.PREMIUM]

  assert.equal(status(TIER.PREMIUM, minWords, NEXT_WEEK), "scheduled")
  assert.equal(status(TIER.PREMIUM, minWords, LAST_WEEK), "published")
  assert.equal(status(TIER.PREMIUM, minWords, null), "published")
  assert.equal(status(TIER.PREMIUM, minWords - 1, NEXT_WEEK), "draft")
  assert.equal(status(TIER.PREMIUM, minWords - 1, LAST_WEEK), "draft")
  assert.equal(status(TIER.PREMIUM_PLUS, 5000, NEXT_WEEK), "draft")
  assert.equal(status(TIER.PREMIUM_PLUS, 5000, LAST_WEEK), "draft")
  assert.equal(status(TIER.FREE, 5000, LAST_WEEK), "draft")
  assert.equal(status(TIER.PREMIUM, 5000, LAST_WEEK, { hasQuotation: true }), "draft")
  assert.equal(status(TIER.PREMIUM, 5000, LAST_WEEK, { isListingRemoved: true }), "draft")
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
  const long = written(STORY_WORDS.IN_DEPTH)

  assert.equal(step(story(), TIER.PREMIUM), "keep")
  assert.equal(step(story(), TIER.PREMIUM_PLUS), "write")
  assert.equal(step(story({ status: "draft" }), TIER.PREMIUM_PLUS), "write")
  assert.equal(step(story({ content: long }), TIER.PREMIUM_PLUS), "hold")
  assert.equal(step(story({ content: long, status: "draft" }), TIER.PREMIUM_PLUS), "keep")
  assert.equal(step(story(), TIER.PREMIUM_PLUS, true), "keep")
  assert.equal(step(story({ generationStatus: "failed" }), TIER.PREMIUM), "write")
  assert.equal(step(story({ status: "archived" }), TIER.PREMIUM_PLUS), "keep")

  const heldFailure = story({ status: "draft", generationStatus: "failed" })
  assert.equal(step(heldFailure, TIER.PREMIUM), "keep")
  assert.equal(step(heldFailure, TIER.PREMIUM_PLUS), "write")
  assert.equal(
    step({ ...heldFailure, content: BLOG_PLACEHOLDER_CONTENT }, TIER.PREMIUM),
    "write"
  )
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
    reason(story({ content: written(STORY_WORDS.IN_DEPTH) }), PREMIUM_PLUS, true),
    null
  )
})

test("a story that goes live unapproved is named first, whatever its last run did", () => {
  const reason = (state: StoryState, tier: Tier, isApproved = false) =>
    getStoryReviewReason(state, tier, isApproved, NOW)
  const old = `## Executive Summary & Quick Verdict\n\n${words(800)}`
  const { UNAPPROVED, OLD_TEXT, PLAN_ENDED, DRAFT, FAILED } = STORY_REVIEW_REASON

  const unsettled: Partial<StoryState>[] = [
    { generationStatus: "failed" },
    { generationStatus: "generating" },
  ]
  unsettled.forEach((state) => {
    assert.equal(reason(story(state), TIER.PREMIUM_PLUS), UNAPPROVED)
    assert.equal(reason(story({ ...state, content: old }), TIER.PREMIUM), OLD_TEXT)
    assert.equal(reason(story({ ...state, status: "draft" }), TIER.PREMIUM_PLUS), DRAFT)
  })
  assert.equal(
    reason(
      story({ generationStatus: "failed", content: BLOG_PLACEHOLDER_CONTENT }),
      TIER.PREMIUM_PLUS
    ),
    FAILED
  )

  assert.equal(reason(story({ content: old }), TIER.PREMIUM), OLD_TEXT)
  assert.equal(reason(story({ content: old }), TIER.PREMIUM, true), null)
  assert.equal(reason(story({ content: old, status: "published" }), TIER.PREMIUM), null)

  assert.equal(reason(story(), TIER.FREE), PLAN_ENDED)
  assert.equal(reason(story({ status: "published" }), TIER.FREE), PLAN_ENDED)
  assert.equal(reason(story({ status: "draft" }), TIER.FREE), null)
  assert.deepEqual(Object.values(STORY_REVIEW_REASON).slice(0, 2), [UNAPPROVED, OLD_TEXT])
})

test("the current writer's stories are told apart from the previous one's", () => {
  const { sections } = STORY_SPEC[TIER.PREMIUM]
  sections.forEach(({ heading }) => assert.equal(isOldText(`Intro\n\n## ${heading}\n\nText`), false))
  assert.equal(isOldText("## The Core Problem: Why Modern Workflows Break\n\nText"), true)
  assert.equal(isOldText("Text without headings"), true)
})

test("an approval counts for its own plan and below", () => {
  assert.equal(isApprovedForPlan(TIER.PREMIUM, TIER.PREMIUM), true)
  assert.equal(isApprovedForPlan(TIER.PREMIUM_PLUS, TIER.PREMIUM), true)
  assert.equal(isApprovedForPlan(TIER.PREMIUM, TIER.PREMIUM_PLUS), false)
  assert.equal(isApprovedForPlan(undefined, TIER.PREMIUM), false)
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
  assert.match(none, new RegExp(`author: "${SITE_CONFIG.name}"\\nlabel: "${BLOG_ARTICLE_LABEL}"`))
  assert.ok(!none.includes("Key Strengths") && !none.includes("Tradeoffs"))
  const some = generateBlogMarkdown({ ...base, pros: ["Fast"], cons: [] })
  assert.ok(some.includes("### Key Strengths\n- Fast") && !some.includes("Tradeoffs"))
})
