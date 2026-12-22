import { marked } from "marked"

const WORDS_PER_MINUTE = 200

const CODE_FENCE = /^(```|~~~)[\s\S]*?^\1[^\S\n]*$/gm
const CODE_SPAN = /`[^`\n]+`/g
const HTML_TAG = /<[^>]+>/g
const HTML_ENTITY = /&#?\w+;/g
const WORD = /[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu

const MIN_SPOKEN_WORDS = 5
const SPEECH_CONTEXT_CHARS = 60
// Below this a leftover quotation reads as a label or a button; from here on it holds a story back.
const LONG_QUOTE_WORDS = 8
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
const CREDIT_ON_ITS_OWN_LINE = /^\s*[*_]*(?:[—–―~]|--?)\s*[*_]*\p{Lu}/u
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

const countQuotedWords = (quote: RegExpMatchArray): number =>
  (quote[1] ?? quote[2]).match(WORD)?.length ?? 0

const hasQuote = (text: string, minWords: number): boolean =>
  [...text.matchAll(QUOTED_TEXT)].some((quote) => countQuotedWords(quote) >= minWords)

const isSpokenQuote = (paragraph: string, quote: RegExpMatchArray): boolean => {
  if (countQuotedWords(quote) < MIN_SPOKEN_WORDS) return false
  const start = quote.index ?? 0
  const end = start + quote[0].length
  const before = paragraph.slice(Math.max(0, start - SPEECH_CONTEXT_CHARS), start)
  const after = paragraph.slice(end, end + SPEECH_CONTEXT_CHARS)
  return (
    SPEECH_VERB.test(before) || SPEECH_VERB.test(after) || CREDIT_AFTER_QUOTE.test(after)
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
      if (
        CREDIT_ON_ITS_OWN_LINE.test(line) &&
        previous !== -1 &&
        hasQuote(kept[previous], MIN_SPOKEN_WORDS)
      ) {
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
  metaDescription: string
  excerpt: string
  verdictSummary: string | null
  content: string
  pros: string[]
  cons: string[]
  faqs: Array<{ question: string; answer: string }> | null
}

// True when a long quotation is left in any text a reader or a search engine sees. The rules above
// cannot tell who said it, so a person has to look.
export const hasLongQuotation = (story: StoryTexts): boolean =>
  [
    story.title,
    story.metaDescription,
    story.excerpt,
    story.verdictSummary ?? "",
    ...story.pros,
    ...story.cons,
    ...(story.faqs ?? []).flatMap(({ question, answer }) => [question, answer]),
    ...story.content.replace(CODE_FENCE, "").replace(CODE_SPAN, "").split("\n"),
  ].some((text) => BLOCKQUOTE.test(text) || hasQuote(text, LONG_QUOTE_WORDS))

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
