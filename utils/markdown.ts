import { marked, type Tokens } from "marked"
import { SITE_CONFIG } from "@/constants/site"
import { escapeHtml, escapeHtmlKeepingEntities } from "@/utils/html"
import { isOwnUrl, isSiteUrl } from "@/utils/own-links"
import { slugify } from "@/utils/slug"
import { markdownHeading, markdownHeadingAnchor } from "@/utils/styles"
import { NOFOLLOW_LINK_REL } from "@/utils/urls"

export interface OwnLinks {
  urls: readonly string[]
  rel: string
}

const SAFE_PROTOCOLS = ["http:", "https:", "mailto:"]

// Paths and #anchors resolve against our own site, the way a browser reads them.
const parseSafeUrl = (href: string): URL | null => {
  try {
    const url = new URL(href, SITE_CONFIG.url)
    return SAFE_PROTOCOLS.includes(url.protocol) ? url : null
  } catch {
    return null
  }
}

const getRel = (href: string, url: URL, ownLinks?: OwnLinks): string | null => {
  if (url.protocol === "mailto:" || isSiteUrl(url)) return null
  return ownLinks && isOwnUrl(href, ownLinks.urls) ? ownLinks.rel : NOFOLLOW_LINK_REL
}

const toAttributes = (attributes: Record<string, string | null | undefined>) =>
  Object.entries(attributes)
    .filter(([, value]) => typeof value === "string")
    .map(([name, value]) => ` ${name}="${escapeHtml(value!)}"`)
    .join("")

// Stories repeat text from makers' websites, so nothing in the Markdown may reach the page as raw
// HTML or as a link that runs code.
export const renderMarkdown = (
  markdown: string,
  { headingOffset = 1, ownLinks }: { headingOffset?: number; ownLinks?: OwnLinks } = {}
): string => {
  const seenIds = new Set<string>()
  const renderer = new marked.Renderer()

  renderer.html = ({ text }) => escapeHtml(text)

  // marked prints text after an opening <pre> or <kbd> unescaped, because it expects that tag to
  // stay raw. Here the tag is escaped, so the text after it must be too.
  renderer.text = function (token) {
    return "tokens" in token && token.tokens
      ? this.parser.parseInline(token.tokens)
      : escapeHtmlKeepingEntities(token.text)
  }

  renderer.link = function ({ href, title, tokens }: Tokens.Link) {
    const content = this.parser.parseInline(tokens)
    const target = href.replace(/&amp;/g, "&")
    const url = parseSafeUrl(target)
    if (!url) return content
    const rel = getRel(target, url, ownLinks)
    return `<a${toAttributes({ href: target, title, rel })}>${content}</a>`
  }

  renderer.image = ({ href, title, text }: Tokens.Image) => {
    const target = href.replace(/&amp;/g, "&")
    return parseSafeUrl(target)
      ? `<img${toAttributes({ src: target, alt: text, title })}>`
      : escapeHtmlKeepingEntities(text)
  }

  renderer.heading = function (token) {
    const depth = Math.min(token.depth + headingOffset, 6)
    const inlineContent = this.parser.parseInline(token.tokens)
    const baseId = slugify(token.text.replace(/<[^>]+>/g, "").trim(), "section")
    let id = baseId
    let counter = 1
    while (seenIds.has(id)) {
      id = `${baseId}-${counter}`
      counter++
    }
    seenIds.add(id)

    return `<h${depth} id="${id}" class="${markdownHeading}"><span>${inlineContent}</span><a href="#${id}" class="${markdownHeadingAnchor}" aria-label="Link to section">#</a></h${depth}>`
  }

  return marked.parse(markdown, { renderer, async: false }) as string
}
