import dns from "node:dns"
import { ApiError, GoogleGenAI } from "@google/genai"
import { z } from "zod"
import { isSafeUrl, fetchHtmlSafely } from "@/lib/ai/url-security"
import { parseHtmlContent } from "@/lib/ai/html-parser"
import {
  buildAdditionsPrompt,
  buildStoryPrompt,
  type LaunchItemData,
  type StoryPage,
} from "@/lib/ai/story-prompt"
import type { StorySpec } from "@/lib/ai/story-spec"
import { SITE_CONFIG } from "@/constants/site"
import { slugify } from "@/utils/slug"
import { cleanMarkdown } from "@/utils/blog/clean-markdown"
import {
  addToSections,
  countWords,
  getReadingMinutes,
  hasLongQuotation,
  removeQuotations,
} from "@/utils/blog/story-text"
import { getOwnUrls } from "@/utils/own-links"

try {
  dns.setDefaultResultOrder("ipv4first")
} catch {
  // Ignore in environments where setDefaultResultOrder is not supported
}

// The model answers 503 during short demand spikes. The time budget still ends the retries.
const MODEL_ATTEMPTS = 3
const MAX_ADDITION_PASSES = 2
const DEFAULT_MODEL = "gemini-3.5-flash-lite"

export interface GeneratedBlogData {
  title: string
  slug: string
  metaTitle: string
  metaDescription: string
  excerpt: string
  verdictSummary: string
  pros: string[]
  cons: string[]
  // Holds a story that would otherwise go live by itself.
  hasQuotation: boolean
  wordCount: number
  readingTimeMinutes: number
  contentMarkdown: string
  faqs: Array<{ question: string; answer: string }>
}

const requiredText = z.string().trim().min(1)
const optionalText = z.string().trim().catch("")
const textList = z
  .array(z.string().trim())
  .catch([])
  .transform((items) => items.filter(Boolean))

const storyResponseSchema = z.object({
  title: requiredText,
  metaDescription: requiredText,
  excerpt: requiredText,
  verdictSummary: requiredText,
  contentMarkdown: requiredText,
  slug: optionalText,
  metaTitle: optionalText,
  pros: textList,
  cons: textList,
  faqs: z
    .array(z.object({ question: requiredText, answer: requiredText }))
    .catch([]),
})

export const parseStoryResponse = (rawJson: string | undefined) => {
  if (!rawJson?.trim()) throw new Error("The AI model returned an empty story.")

  let json: unknown
  try {
    json = JSON.parse(rawJson)
  } catch {
    throw new Error("The AI model returned a story that is not valid JSON.")
  }

  const parsed = storyResponseSchema.safeParse(json)
  if (!parsed.success) {
    const fields = [
      ...new Set(parsed.error.issues.map(({ path }) => path.join(".") || "story")),
    ]
    throw new Error(
      `The AI story is missing required fields: ${fields.join(", ")}.`
    )
  }
  return parsed.data
}

const additionsSchema = z.object({
  additions: z.array(z.object({ heading: requiredText, markdown: requiredText })),
})

const ADDITIONS_RESPONSE = {
  type: "object",
  required: ["additions"],
  properties: {
    additions: {
      type: "array",
      items: {
        type: "object",
        required: ["heading", "markdown"],
        properties: { heading: { type: "string" }, markdown: { type: "string" } },
      },
    },
  },
}

const cleanTitle = (title: string) =>
  title
    .replace(/\s+Review:?\s*/gi, ": ")
    .replace(/:\s*Review\s*:/gi, ": ")
    .replace(/:\s*:/g, ":")
    .replace(/\s{2,}/g, " ")
    .trim()

const buildSlug = (name: string, suggested: string) => {
  const brand = slugify(name, "blog")
  const slug = slugify(suggested, brand)
    .replace(/-review(?=-|$)/g, "")
    .replace(/-202\d(?=-|$)/g, "")
    .replace(/--+/g, "-")
    .replace(/^-|-$/g, "")
  return slug.startsWith(brand) ? slug : `${brand}-${slug}`
}

const loadStoryPage = async (
  url: string,
  maxChars: number
): Promise<StoryPage | null> => {
  if (!isSafeUrl(url).safe) return null
  try {
    const { html } = await fetchHtmlSafely(url)
    const { title, metaDescription, cleanedText } = parseHtmlContent(html, url)
    return { title, description: metaDescription, text: cleanedText.slice(0, maxChars) }
  } catch (error) {
    console.warn(`[Launch story] Could not read ${url}:`, error)
    return null
  }
}

// Rejects the moment the signal fires, even if the wrapped call ignores it.
const withSignal = <T>(work: Promise<T>, signal: AbortSignal): Promise<T> =>
  new Promise((resolve, reject) => {
    const onAbort = () => reject(new Error("The story took too long to write."))
    if (signal.aborted) onAbort()
    signal.addEventListener("abort", onAbort, { once: true })
    work
      .then(resolve, (error) => (signal.aborted ? onAbort() : reject(error)))
      .finally(() => signal.removeEventListener("abort", onAbort))
  })

const callModel = async (
  contents: string,
  {
    apiKey,
    signal,
    responseSchema,
  }: { apiKey: string; signal: AbortSignal; responseSchema?: object }
) => {
  try {
    const response = await new GoogleGenAI({ apiKey }).models.generateContent({
      model: process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL,
      contents,
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: responseSchema,
        temperature: 0.25,
        abortSignal: signal,
        httpOptions: { retryOptions: { attempts: MODEL_ATTEMPTS } },
      },
    })
    return response.text
  } catch (error) {
    // The SDK puts the raw JSON body in the message, which is unreadable in the admin panel.
    if (error instanceof ApiError) {
      throw new Error(`The AI model is unavailable (error ${error.status}).`, {
        cause: error,
      })
    }
    throw error
  }
}

const tidyText = (text: string) => removeQuotations(cleanMarkdown(text))
const tidyList = (items: string[]) => items.map(tidyText).filter(Boolean)

// The model reads the maker's website, so every field can carry HTML, links or testimonials from
// it. A required field that held nothing else falls back to the maker's own tagline.
const tidyStory = (
  story: ReturnType<typeof parseStoryResponse>,
  item: LaunchItemData
) => {
  const contentMarkdown = removeQuotations(
    cleanMarkdown(story.contentMarkdown, getOwnUrls(item)).replace(/^#\s+.+\n+/, "")
  )
  const excerpt = tidyText(story.excerpt) || item.tagline
  return {
    ...story,
    title: tidyText(story.title) || `${item.name}: ${item.tagline}`,
    metaTitle: tidyText(story.metaTitle),
    metaDescription: tidyText(story.metaDescription) || excerpt,
    excerpt,
    verdictSummary: tidyText(story.verdictSummary) || excerpt,
    pros: tidyList(story.pros),
    cons: tidyList(story.cons),
    faqs: story.faqs
      .map(({ question, answer }) => ({
        question: tidyText(question),
        answer: tidyText(answer),
      }))
      .filter(({ question, answer }) => question && answer),
    contentMarkdown,
    wordCount: countWords(contentMarkdown),
  }
}

type TidyStory = ReturnType<typeof tidyStory>
type AskModel = (
  prompt: string,
  responseSchema?: object
) => Promise<string | undefined>

// The model tends to stop early with facts left over, so a short draft gets extra passes that only
// add to it. The draft is already usable: if a pass fails, runs out of time or adds nothing, what
// is there stands.
const completeStory = async (
  draft: TidyStory,
  ask: AskModel,
  { prompt, spec, item }: { prompt: string; spec: StorySpec; item: LaunchItemData },
  passesLeft = MAX_ADDITION_PASSES
): Promise<TidyStory> => {
  if (passesLeft === 0 || draft.wordCount >= spec.promisedWords) return draft

  let longer: TidyStory
  try {
    const response = await ask(
      buildAdditionsPrompt(prompt, draft, spec),
      ADDITIONS_RESPONSE
    )
    const { additions } = additionsSchema.parse(JSON.parse(response ?? ""))
    longer = tidyStory(
      { ...draft, contentMarkdown: addToSections(draft.contentMarkdown, additions) },
      item
    )
  } catch (error) {
    console.warn("[Launch story] Kept the short draft:", error)
    return draft
  }
  return longer.wordCount > draft.wordCount
    ? completeStory(longer, ask, { prompt, spec, item }, passesLeft - 1)
    : draft
}

export const generateLaunchBlog = async (
  item: LaunchItemData,
  { spec, signal }: { spec: StorySpec; signal: AbortSignal }
): Promise<GeneratedBlogData> => {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured on the server.")

  const page = await withSignal(
    loadStoryPage(item.websiteUrl, spec.pageTextChars),
    signal
  )
  const ask: AskModel = (contents, responseSchema) =>
    withSignal(callModel(contents, { apiKey, signal, responseSchema }), signal)

  const prompt = buildStoryPrompt({ item, spec, page })
  const draft = tidyStory(parseStoryResponse(await ask(prompt)), item)
  const story = await completeStory(draft, ask, { prompt, spec, item })

  return {
    title: cleanTitle(story.title),
    slug: buildSlug(item.name, story.slug || story.title),
    metaTitle: cleanTitle(
      story.metaTitle || `${item.name}: ${item.tagline} | ${SITE_CONFIG.name}`
    ),
    metaDescription: story.metaDescription,
    excerpt: story.excerpt,
    verdictSummary: story.verdictSummary,
    pros: story.pros,
    cons: story.cons,
    faqs: story.faqs,
    contentMarkdown: story.contentMarkdown,
    hasQuotation: hasLongQuotation({ ...story, content: story.contentMarkdown }),
    wordCount: story.wordCount,
    readingTimeMinutes: getReadingMinutes(story.wordCount),
  }
}
