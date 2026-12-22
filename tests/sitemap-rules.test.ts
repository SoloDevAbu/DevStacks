import test from "node:test"
import assert from "node:assert/strict"
import {
  findSitemapPageProblems,
  isTransientResponse,
  parseSitemapUrls,
} from "../scripts/seo/lib/sitemap-rules"

const URL_ = "https://www.launchnests.com/tools/docker"

const page = (canonical = URL_, robots = "index, follow") =>
  `<html><head><meta name="robots" content="${robots}"><link rel="canonical" href="${canonical}"></head></html>`

const check = (
  overrides: Partial<Parameters<typeof findSitemapPageProblems>[0]> = {}
) =>
  findSitemapPageProblems({
    url: URL_,
    status: 200,
    html: page(),
    ...overrides,
  })

test("a healthy page has no problems", () => {
  assert.deepEqual(check(), [])
  assert.deepEqual(check({ html: page(`${URL_}/`) }), [])
})

test("non-200 answers are reported with their target", () => {
  assert.deepEqual(check({ status: 404 }), ["status 404"])
  assert.deepEqual(check({ status: 308, location: "/tools" }), [
    "status 308 to /tools",
  ])
})

test("noindex is found in the meta tags and the header", () => {
  assert.deepEqual(check({ html: page(URL_, "noindex, follow") }), [
    "noindex meta: noindex, follow",
  ])
  assert.deepEqual(check({ robotsHeader: "noindex" }), [
    "noindex header: noindex",
  ])
})

test("wrong and missing canonicals are reported", () => {
  const other = "https://www.launchnests.com/tools"
  assert.deepEqual(check({ html: page(other) }), [
    `canonical points to ${other}`,
  ])
  assert.deepEqual(check({ html: "<html><head></head></html>" }), [
    "canonical missing",
  ])
})

test("encoded and raw forms of a non-English URL are the same canonical", () => {
  const raw = "https://www.launchnests.com/tools/超稳api"
  assert.deepEqual(check({ url: raw, html: page(encodeURI(raw)) }), [])
})

test("parseSitemapUrls reads page URLs and decodes entities", () => {
  const xml = `<?xml version="1.0"?><urlset><url><loc>https://a.test/x?a=1&amp;b=2</loc></url><url><loc>
    https://a.test/y</loc></url></urlset>`
  assert.deepEqual(parseSitemapUrls(xml), [
    "https://a.test/x?a=1&b=2",
    "https://a.test/y",
  ])
})

test("server errors and cut-off pages are transient, real failures are not", () => {
  assert.equal(isTransientResponse({ status: 503, html: "" }), true)
  assert.equal(isTransientResponse({ status: 200, html: "<html><head>" }), true)
  assert.equal(isTransientResponse({ status: 200, html: page() }), false)
  assert.equal(isTransientResponse({ status: 404, html: "" }), false)
  assert.deepEqual(check({ html: "<html><head>" }), [
    "page cut off before </html>",
  ])
})
