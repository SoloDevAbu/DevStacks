import { marked } from "marked"

const WORDS_PER_MINUTE = 200

const CODE_FENCE = /^(```|~~~)[\s\S]*?^\1[^\S\n]*$/gm
const HTML_TAG = /<[^>]+>/g
const HTML_ENTITY = /&#?\w+;/g
const WORD = /[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu

const MIN_SPOKEN_WORDS = 5
const SPEECH_CONTEXT_CHARS = 60
const QUOTED_TEXT = /["“]([^"“”\n]+)["”]/g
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

const isSpokenQuote = (paragraph: string, quote: RegExpMatchArray): boolean => {
  if ((quote[1].match(WORD)?.length ?? 0) < MIN_SPOKEN_WORDS) return false
  const start = quote.index ?? 0
  const end = start + quote[0].length
  const before = paragraph.slice(Math.max(0, start - SPEECH_CONTEXT_CHARS), start)
  const after = paragraph.slice(end, end + SPEECH_CONTEXT_CHARS)
  return SPEECH_VERB.test(before) || SPEECH_VERB.test(after)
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

// We never interview makers, so any quotation in a generated story is invented. Blockquotes and
// sentences that put words in someone's mouth are dropped.
export const removeQuotations = (markdown: string): string => {
  let isCode = false
  return markdown
    .split("\n")
    .flatMap((line) => {
      if (/^\s*(```|~~~)/.test(line)) {
        isCode = !isCode
        return [line]
      }
      if (isCode) return [line]
      if (/^\s*>/.test(line)) return []
      const kept = removeSpokenSentences(line)
      return kept !== line && EMPTY_LIST_ITEM.test(kept) ? [] : [kept]
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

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
