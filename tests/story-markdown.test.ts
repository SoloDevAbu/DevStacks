import test from "node:test"
import assert from "node:assert/strict"
import { GUIDES } from "@/constants/guides"
import { SITE_CONFIG } from "@/constants/site"
import { cleanMarkdown } from "@/utils/blog/clean-markdown"
import { renderMarkdown } from "@/utils/markdown"
import { getOwnUrls, isOwnUrl } from "@/utils/own-links"
import { NOFOLLOW_LINK_REL } from "@/utils/urls"

const OWN = getOwnUrls({
  websiteUrl: "https://www.acme.test/",
  githubUrl: "https://github.com/acme/app",
  demoVideoUrl: "https://youtube.com/watch?v=abc",
})

// Everything the browser would treat as markup, apart from what the renderer writes itself.
const tagsIn = (html: string) =>
  [...html.matchAll(/<([a-z][a-z0-9]*)/gi)].map(([, name]) => name.toLowerCase())

test("raw HTML in a story is shown as text, never run", () => {
  const hostile = [
    "<script>alert(1)</script>",
    "Text <script>alert(1)</script> text",
    "<img src=x onerror=alert(1)>",
    "Text <img src=x onerror=alert(1)> text",
    "Text <kbd> <img/onerror=alert(1) src=x> text",
    "Text <pre> <img src=x onerror=alert(1)//",
    "<iframe src=https://evil.test></iframe>",
    "<svg/onload=alert(1)>",
    "## Title <img src=x onerror=alert(1)>",
    "- item <b onclick=alert(1)>x</b>",
    "| a |\n|---|\n| <img src=x onerror=alert(1)> |",
    "[<img src=x onerror=alert(1)>](https://acme.test)",
    "<!-- --><script>alert(1)</script>",
  ]
  hostile.forEach((markdown) => {
    const html = renderMarkdown(markdown)
    const tags = tagsIn(html)
    ;["script", "img", "iframe", "svg", "kbd", "b"].forEach((tag) =>
      assert.ok(!tags.includes(tag), `${markdown} -> ${html}`)
    )
  })
})

test("only http, https, mailto and # addresses become links or images", () => {
  const refused = [
    "[x](javascript:alert(1))",
    "[x](JaVaScRiPt:alert(1))",
    "[x](<java\tscript:alert(1)>)",
    "[x](\u0001javascript:alert(1))",
    "[x](data:text/html;base64,PHNjcmlwdD4=)",
    "[x](vbscript:msgbox(1))",
    "[a]: javascript:alert(1)\n\n[x][a]",
    "![x](javascript:alert(1))",
    "![x](data:image/svg+xml;base64,PHN2Zz4=)",
  ]
  refused.forEach((markdown) => {
    const html = renderMarkdown(markdown)
    assert.doesNotMatch(html, /href=|src=/i, `${markdown} -> ${html}`)
    assert.match(html, /x/)
  })
  // An encoded colon is written out as text, so the browser does not decode it into a scheme.
  assert.match(renderMarkdown("[x](javascript&#58;alert(1))"), /href="javascript&amp;#58;/)
  assert.doesNotMatch(renderMarkdown('[x](https://a.test "\\" onclick=alert(1) \\"")'), /" onclick/)

  assert.match(renderMarkdown("[x](#limits)"), /<a href="#limits">x<\/a>/)
  assert.match(renderMarkdown("[x](mailto:hi@acme.test)"), /<a href="mailto:hi@acme.test">/)
  assert.match(renderMarkdown("[x](https://a.test/?a=1&b=2)"), /href="https:\/\/a.test\/\?a=1&amp;b=2"/)
  assert.match(renderMarkdown("![Alt](https://a.test/i.png)"), /<img src="https:\/\/a.test\/i.png" alt="Alt">/)
})

test("external links are nofollow, except the listing's own", () => {
  const relOf = (markdown: string, ownLinks = { urls: OWN, rel: "noopener noreferrer" }) =>
    renderMarkdown(markdown, { ownLinks }).match(/rel="([^"]+)"/)?.[1] ?? null

  assert.equal(relOf("[x](https://evil.test)"), NOFOLLOW_LINK_REL)
  assert.equal(relOf("https://evil.test"), NOFOLLOW_LINK_REL)
  assert.equal(relOf("www.evil.test"), NOFOLLOW_LINK_REL)
  assert.equal(relOf("[x](//evil.test)"), NOFOLLOW_LINK_REL)
  assert.equal(relOf("[x](https://acme.test/docs)"), "noopener noreferrer")
  assert.equal(relOf("[x](https://acme.test)", undefined), "noopener noreferrer")
  assert.equal(relOf("[x](/submit)"), null)
  assert.equal(relOf(`[x](${SITE_CONFIG.url}/pricing)`), null)
  assert.match(renderMarkdown("[x](https://acme.test)"), /nofollow/)
})

test("own links are the listing's exact site, repository and demo", () => {
  const own = ["https://acme.test/docs?a=1", "http://www.acme.test", "https://github.com/acme/app/issues"]
  own.forEach((url) => assert.equal(isOwnUrl(url, OWN), true, url))
  assert.equal(isOwnUrl("https://youtube.com/watch?v=abc", OWN), true)

  const foreign = [
    "https://github.com/acme/application",
    "https://github.com/other/app",
    "https://youtube.com/watch?v=other",
    "https://acme.test.evil.test",
    "https://acme.test@evil.test",
    "https://blog.acme.test",
    "javascript:alert(1)",
    "/docs",
  ]
  foreign.forEach((url) => assert.equal(isOwnUrl(url, OWN), false, url))
})

test("links in a story become plain text unless they are the listing's own", () => {
  const clean = (markdown: string) => cleanMarkdown(markdown, OWN)
  const cases: Array<[string, string]> = [
    ["See [the docs](https://evil.test/a) now", "See the docs now"],
    ["See [the docs](https://acme.test/a) now", "See [the docs](https://acme.test/a) now"],
    ["See https://evil.test/a now", "See evil.test/a now"],
    ["See www.evil.test now", "See evil.test now"],
    ["See <https://evil.test/a> now", "See evil.test/a now"],
    ["See https://acme.test/a now", "See https://acme.test/a now"],
    ["See [https://acme.test](https://evil.test) now", "See acme.test now"],
    ["See [the docs][1] now\n\n[1]: https://evil.test", "See the docs now"],
    ["A ![logo](https://acme.test/logo.png) B", "A  B"],
    ["A [![logo](https://a.test/l.png)](https://evil.test) B", "A  B"],
    ["- One [a](https://evil.test)\n  - Two [b](/admin)", "- One a\n  - Two b"],
    ["| a |\n|---|\n| [x](https://evil.test) |", "| a |\n|---|\n| x |"],
    ["### Use [x](https://evil.test)", "### Use x"],
  ]
  cases.forEach(([markdown, expected]) => {
    assert.equal(clean(markdown), expected)
    assert.equal(clean(expected), expected)
  })
})

test("raw HTML is stripped from a story, but code stays as it is", () => {
  const cases: Array<[string, string]> = [
    ["Before\n\n<script>\nalert(1)\n</script>\n\nAfter", "Before\n\n\n\nAfter"],
    ["Before <script>alert(1)</script> after", "Before  after"],
    ["A <b>bold</b> word", "A bold word"],
    ["A <img src=x onerror=alert(1)> word", "A  word"],
    ["<div>\n[x](https://evil.test)\n</div>", "x"],
  ]
  cases.forEach(([markdown, expected]) => assert.equal(cleanMarkdown(markdown), expected))
  assert.doesNotMatch(cleanMarkdown("<scr<b>ipt>alert(1)</scr</b>ipt>"), /<script/)

  const code = [
    "Use `<img src=x>` here",
    "```html\n<script src=\"https://evil.test\"></script>\n```",
    "1. Install:\n\n   ```html\n   <div>https://evil.test</div>\n   ```\n2. Run",
    "Ready in <5 minutes, for 3 < 4 teams & more",
  ]
  code.forEach((markdown) => assert.equal(cleanMarkdown(markdown), markdown))
  assert.equal(
    cleanMarkdown("`<div>` and <div> and\n\n```\n<div>\n```\n\n<div>end</div>"),
    "`<div>` and  and\n\n```\n<div>\n```\n\nend"
  )
})

test("a tag named in a sentence never takes later sections with it", () => {
  const example = '```html\n<script src="https://acme.test/w.js"></script>\n```'
  const tail = `More about it.\n\n## Setup\n\nPaste this:\n\n${example}\n\n## Limits\n\nNo dark mode.`
  for (const tag of ["script", "style", "iframe", "template", "object", "svg", "noscript"]) {
    const sample = tail.replaceAll("script", tag)
    const expected = (start: string) => `${start}\n\n${sample}`
    assert.equal(
      cleanMarkdown(expected(`## What it is\n\nAdd one <${tag}> tag.`)),
      expected("## What it is\n\nAdd one  tag."),
      tag
    )
    // At the start of a line marked reads everything up to the closing tag as one block.
    assert.equal(
      cleanMarkdown(expected(`## What it is\n\n<${tag}> is all you add.`)),
      expected("## What it is\n\n is all you add."),
      tag
    )
    assert.equal(
      cleanMarkdown(expected(`## The <${tag}> tag`)),
      expected("## The  tag"),
      tag
    )
    assert.equal(
      cleanMarkdown(`- Add <${tag}> once\n- Works everywhere\n\n${sample}`),
      `- Add  once\n- Works everywhere\n\n${sample}`,
      tag
    )
  }
})

test("an address in an indented first line does not turn into a link", () => {
  assert.equal(cleanMarkdown("    see https://evil.test now"), "see evil.test now")
})

test("a script inside one paragraph still goes with its content", () => {
  assert.equal(cleanMarkdown("Before <script>alert(1)</script> after."), "Before  after.")
  assert.equal(cleanMarkdown("Before <script>\nalert(1)\n</script> after."), "Before  after.")
  assert.equal(cleanMarkdown("<script>\nalert(1)\n</script>\n\nAfter."), "After.")
  const spread = cleanMarkdown("<script>\nlet a = 1\n\n<img src=x onerror=alert(1)>\n</script>\n\nAfter.")
  assert.doesNotMatch(spread, /<|onerror/)
  assert.match(spread, /After\.$/)
})

test("the guides still render their links, and hold no raw HTML", () => {
  GUIDES.flatMap(({ sections }) => sections).forEach(({ heading, body }) => {
    const html = renderMarkdown(`# ${heading}\n\n${body}`)
    const withoutCode = html.replace(/<(code|pre)[\s\S]*?<\/\1>/g, "")
    assert.doesNotMatch(withoutCode, /&lt;[a-z/]/i, heading)
    const links = [...body.replace(/`[^`]*`/g, "").matchAll(/\]\((\/[^)]*)\)/g)]
    links.forEach(([, href]) => assert.ok(html.includes(`<a href="${href}">`), href))
  })
})
