import { marked, type Token, type Tokens } from "marked"
import { isOwnUrl } from "@/utils/own-links"

// Removing a tag can join text into a new tag or link, so cleaning repeats until nothing changes.
const MAX_PASSES = 5

const HTML_TAG = /<[^>]+>/g
const HTML_COMMENT = /<!--[\s\S]*?-->/g
const UNREADABLE_ELEMENT = "script|style|iframe|noscript|template|object|svg"
const UNREADABLE_START = new RegExp(`^\\s*<(${UNREADABLE_ELEMENT})\\b`, "i")
const UNREADABLE_BLOCK = new RegExp(
  `<(${UNREADABLE_ELEMENT})\\b[^>]*>[\\s\\S]*?</\\1\\s*>`,
  "gi"
)
const ADDRESS_PREFIX = /^(?:(?:https?|ftp):\/\/)?(?:www\.)?/i

const childrenOf = (token: Token): Token[] => {
  if (token.type === "table") {
    const { header, rows } = token as Tokens.Table
    return [...header, ...rows.flat()].flatMap(({ tokens }) => tokens)
  }
  if (token.type === "list") return (token as Tokens.List).items
  return "tokens" in token ? (token.tokens ?? []) : []
}

const HANDLED = ["code", "codespan", "html", "link", "image", "def"]

const findHandled = (tokens: Token[]): Token[] =>
  tokens.flatMap((token) =>
    HANDLED.includes(token.type) ? [token] : findHandled(childrenOf(token))
  )

const cleanLink = (
  { raw, href, text }: Tokens.Link,
  ownUrls: readonly string[]
): string => {
  const isOwn = isOwnUrl(href, ownUrls)
  // A bare address is a link too, so it only becomes plain text without its https:// or www.
  if (raw === text || raw === `<${text}>`) {
    return isOwn ? raw : text.replace(ADDRESS_PREFIX, "")
  }
  const label = cleanPass(text, ownUrls)
  if (!isOwn || !label.trim()) return label.replace(ADDRESS_PREFIX, "")
  return label === text ? raw : `[${label}](${href})`
}

const cleanPass = (source: string, ownUrls: readonly string[]): string => {
  let cursor = 0
  let output = ""

  const copyPast = (text: string) => {
    const start = source.indexOf(text, cursor)
    if (start === -1) return
    output += source.slice(cursor, start + text.length)
    cursor = start + text.length
  }

  for (const token of findHandled(marked.lexer(source))) {
    if (token.type === "code" || token.type === "codespan") {
      // Line by line, because marked removes the indentation of code inside a list.
      token.raw.split("\n").map((line) => line.trim()).filter(Boolean).forEach(copyPast)
      continue
    }

    const start = source.indexOf(token.raw, cursor)
    if (start === -1) continue
    let end = start + token.raw.length
    let replacement = ""

    if (token.type === "link") {
      replacement = cleanLink(token as Tokens.Link, ownUrls)
    } else if (token.type === "def") {
      replacement = isOwnUrl((token as Tokens.Def).href, ownUrls) ? token.raw : ""
    } else if (token.type === "html") {
      const element = token.raw.match(UNREADABLE_START)?.[1]
      const rest = source.slice(start)
      const close = element ? rest.search(new RegExp(`</${element}\\s*>`, "i")) : -1
      if (close >= token.raw.length) end = start + rest.indexOf(">", close) + 1
      else {
        replacement = token.raw
          .replace(HTML_COMMENT, "")
          .replace(UNREADABLE_BLOCK, "")
          .replace(HTML_TAG, "")
      }
    }

    output += source.slice(cursor, start) + replacement
    cursor = end
  }
  return output + source.slice(cursor)
}

// Leaves code as it is, and takes out raw HTML, images and every link that does not lead to the
// listing's own website, repository or demo. The words of a removed link stay.
export const cleanMarkdown = (
  markdown: string,
  ownUrls: readonly string[] = []
): string => {
  let current = markdown.replace(/\r\n?/g, "\n")
  for (let pass = 0; pass < MAX_PASSES; pass++) {
    const next = cleanPass(current, ownUrls)
    if (next === current) break
    current = next
  }
  return current.trim()
}
