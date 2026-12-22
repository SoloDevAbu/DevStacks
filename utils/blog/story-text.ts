import { marked } from "marked"

const WORDS_PER_MINUTE = 200

const CODE_FENCE = /^(```|~~~)[\s\S]*?^\1[^\S\n]*$/gm
const CODE_SPAN = /`[^`\n]+`/g
const HTML_TAG = /<[^>]+>/g
const HTML_ENTITY = /&#?\w+;/g
const WORD = /[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu

const MIN_SPOKEN_WORDS = 5
const SPEECH_CONTEXT_CHARS = 60
const QUOTE_ENTITY = /&(?:quot|ldquo|rdquo|#34|#822[01]);/g
// Double quotes of any style, or single quotes that are not apostrophes.
const QUOTED_TEXT =
  /["“”„«]([^"“”„«»\n]+)["“”»]|(?<![\p{L}\p{N}])['‘]([^\n]+?)['’](?![\p{L}\p{N}])/gu
// "It works." — Jane Doe, or "It works." (Jane Doe)
const CREDIT_AFTER_QUOTE =
  /^[\s*_.,]*(?:(?:[—–―~]|--?)\s*[*_[]*\p{Lu}|\(\p{Lu}[\p{L}.'’-]*\s+\p{Lu})/u
// It works. — Jane Doe, CTO
const CREDITED_LINE =
  /[.!?]["”’*_]*\s*(?:[—–―]|--)\s*[*_]*\p{Lu}[\p{L}.'’-]*(?:\s+\p{Lu}[\p{L}.'’-]*){1,3}(?:,[^.!?\n]*)?[*_]*\s*$/u
// A single hyphen starts a list item far more often than a credit, so it does not count here.
const CREDIT_ON_ITS_OWN_LINE = /^\s*[*_]*(?:[—–―~]|--)\s*[*_]*\p{Lu}/u

const NAME = "\\p{Lu}[\\p{L}.'’-]*(?:\\s+\\p{Lu}[\\p{L}.'’-]*){0,3}"
const ROLES = [
  "founder",
  "engineer",
  "developer",
  "designer",
  "manager",
  "director",
  "head",
  "owner",
  "maker",
  "freelancer",
  "consultant",
  "analyst",
  "architect",
  "marketer",
  "president",
  "student",
  "teacher",
]
const ROLE = ROLES.map((role) => `[${role[0].toUpperCase()}${role[0]}]${role.slice(1)}`).join("|")
const JOB = `(?:[\\p{L}-]+\\s+){0,2}(?:(?:CEO|CTO|COO|CFO|CMO|VP)(?:\\s+\\p{Lu}\\p{L}*)?|(?:[Cc]o-?)?(?:${ROLE}))`
// "at Acme" or ", Acme", but not the "tools" of "Docs, developer tools".
const EMPLOYER = "(?:\\s*[,)@&]|\\s+(?:at|of|for|from|in|and)\\b)[^.!?:\"“”\\n]{0,60}"
// Jane Doe, CTO at Acme. A name alone reads like a feature ("Sales Analysis"), so without a job the
// quotation stays and holds the story for review.
const CREDIT = `${NAME}[*_]*\\s*[,(]\\s*(?!the\\b)${JOB}(?:${EMPLOYER})?[*_]*`

// Jane Doe, CTO: "It works."
const CREDIT_BEFORE_QUOTE = new RegExp(
  `(?:^|[.!?]\\s)[\\s*_+\\d.)-]*${CREDIT}:[*_\\s]*$`,
  "u"
)
// "It works," Jane Doe, CTO
const CREDIT_AFTER_COMMA = new RegExp(`^[*_]*,\\s*[*_]*${CREDIT}(?:[.!?]|$)`, "u")
const CREDIT_LINE = new RegExp(`^[\\s*_-]*${CREDIT}:?[*_]*\\s*$`, "u")

const SPEECH_VERB =
  /\b(?:says?|said|saying|explains?|explained|told|tells|recalls?|recalled|states?|stated|noted|adds|added|commented|remarked|wrote|according to|in the words of)\b/i

// Counts the words a reader sees: no Markdown symbols, link targets or code samples.
export const countWords = (markdown: string): number => {
  const html = marked.parse(markdown.replace(CODE_FENCE, ""), {
    async: false,
  }) as string
  const text = html.replace(HTML_TAG, " ").replace(HTML_ENTITY, "'")
  return text.match(WORD)?.length ?? 0
}

export const getReadingMinutes = (words: number): number =>
  Math.max(1, Math.round(words / WORDS_PER_MINUTE))

const textOf = (quote: RegExpMatchArray): string => quote[1] ?? quote[2]

const countQuotedWords = (quote: RegExpMatchArray): number =>
  textOf(quote).match(WORD)?.length ?? 0

const hasQuote = (text: string, minWords: number): boolean =>
  [...text.matchAll(QUOTED_TEXT)].some((quote) => countQuotedWords(quote) >= minWords)

// True for a line that holds one quotation and nothing else.
const isLoneQuote = (line: string): boolean => {
  const quotes = [...line.matchAll(QUOTED_TEXT)]
  return (
    quotes.length === 1 &&
    countQuotedWords(quotes[0]) >= MIN_SPOKEN_WORDS &&
    /^[\s*_.,+-]*$/.test(line.replace(quotes[0][0], ""))
  )
}

const isCreditedAcrossLines = (previous: string, line: string): boolean =>
  isLoneQuote(previous)
    ? CREDIT_ON_ITS_OWN_LINE.test(line) || CREDIT_LINE.test(line)
    : isLoneQuote(line) && CREDIT_LINE.test(previous)

const isSpokenQuote = (paragraph: string, quote: RegExpMatchArray): boolean => {
  if (countQuotedWords(quote) < MIN_SPOKEN_WORDS) return false
  const start = quote.index ?? 0
  const end = start + quote[0].length
  const before = paragraph.slice(Math.max(0, start - SPEECH_CONTEXT_CHARS), start)
  const after = paragraph.slice(end, end + SPEECH_CONTEXT_CHARS)
  // The comma sits inside the quotation marks in American style.
  const comma = /,\s*$/.test(textOf(quote)) ? "," : ""
  return (
    SPEECH_VERB.test(before) ||
    SPEECH_VERB.test(after) ||
    CREDIT_AFTER_QUOTE.test(after) ||
    CREDIT_BEFORE_QUOTE.test(paragraph.slice(0, start)) ||
    CREDIT_AFTER_COMMA.test(comma + paragraph.slice(end))
  )
}

const removeSpokenSentences = (line: string): string => {
  for (const quote of line.matchAll(QUOTED_TEXT)) {
    if (!isSpokenQuote(line, quote)) continue

    const start = quote.index ?? 0
    const end = start + quote[0].length
    const before = line.slice(0, start)
    const sentenceStart = Math.max(
      ...[...before.matchAll(/[.!?]\s+|^\s*(?:[-*+]|\d+\.)\s+/g)].map(
        (match) => (match.index ?? 0) + match[0].length
      ),
      0
    )
    const sentenceEnd = line.slice(end).search(/[.!?](?:\s|$)/)
    // A quote that ends its own sentence ("It works.") has nothing after it to remove.
    const rest = sentenceEnd === -1 ? "" : line.slice(end + sentenceEnd + 1)
    return removeSpokenSentences(
      `${line.slice(0, sentenceStart)}${rest.trimStart()}`.trimEnd()
    )
  }
  return line
}

const EMPTY_LIST_ITEM = /^\s*(?:[-*+]|\d+\.)\s*$/

const BLOCKQUOTE = /^\s*>/

// We never interview makers, so any quotation in a generated story is invented or copied from a
// testimonial. Blockquotes and sentences that put words in someone's mouth are dropped.
export const removeQuotations = (markdown: string): string => {
  let isCode = false
  const kept: string[] = []

  for (const source of markdown.split("\n")) {
    const line = isCode ? source : source.replace(QUOTE_ENTITY, '"')
    if (/^\s*(```|~~~)/.test(line)) isCode = !isCode
    else if (!isCode) {
      if (BLOCKQUOTE.test(line)) continue

      const previous = kept.findLastIndex((text) => text.trim() !== "")
      if (previous !== -1 && isCreditedAcrossLines(kept[previous], line)) {
        kept.length = previous
        continue
      }

      const rest = removeSpokenSentences(line)
      const isEmptied = rest !== line && EMPTY_LIST_ITEM.test(rest)
      if (!isEmptied && !CREDITED_LINE.test(rest)) kept.push(rest)
      continue
    }
    kept.push(line)
  }

  return kept
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

interface StoryTexts {
  title: string
  metaTitle: string
  metaDescription: string
  excerpt: string
  verdictSummary: string | null
  content: string
  pros: string[]
  cons: string[]
  faqs: Array<{ question: string; answer: string }> | null
}

// Lines that read on belong together, so a quotation that wraps is seen whole.
const PARAGRAPH_BREAK = /\n(?=\s*(?:\n|[-*+#|>]|\d+\.))/

// True when a quotation longer than a label is left in any text a reader or a search engine sees.
// The rules above cannot tell who said it, so a person has to look.
export const hasLongQuotation = (story: StoryTexts): boolean =>
  [
    story.title,
    story.metaTitle,
    story.metaDescription,
    story.excerpt,
    story.verdictSummary ?? "",
    ...story.pros,
    ...story.cons,
    ...(story.faqs ?? []).flatMap(({ question, answer }) => [question, answer]),
    ...story.content.replace(CODE_FENCE, "").replace(CODE_SPAN, "code").split(PARAGRAPH_BREAK),
  ].some(
    (text) =>
      BLOCKQUOTE.test(text) || hasQuote(text.replace(/\n/g, " "), MIN_SPOKEN_WORDS)
  )

// Puts each addition at the end of the `##` section it names. One that names no section of the
// story is dropped.
export const addToSections = (
  markdown: string,
  additions: ReadonlyArray<{ heading: string; markdown: string }>
): string =>
  markdown
    .split(/^(?=## )/m)
    .map((section) => {
      const heading = section.match(/^## (.+)/)?.[1].trim().toLowerCase()
      const added = additions
        .filter((addition) => addition.heading.replace(/^#+\s*/, "").trim().toLowerCase() === heading)
        .map((addition) => addition.markdown.replace(/^#{1,2} .*\n*/gm, "").trim())
        .filter(Boolean)
      return [section.trim(), ...added].join("\n\n")
    })
    .join("\n\n")
    .trim()
