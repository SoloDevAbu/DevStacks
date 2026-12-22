import test from "node:test"
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"

const APP_DIR = path.join(process.cwd(), "app")

const pageFiles = readdirSync(APP_DIR, { recursive: true, encoding: "utf8" })
  .filter((file) => /^(page|layout|route)\.tsx?$/.test(path.basename(file)))
  .map((file) => ({
    file: file.replaceAll("\\", "/"),
    source: readFileSync(path.join(APP_DIR, file), "utf8"),
  }))

const STATIC_SLUG_PAGES = [
  "directories",
  "glossary",
  "guides",
  "free-tools",
].map((section) => `${section}/[slug]/page.tsx`)

// With dynamicParams = false, revalidatePath drops the prerendered entry and Next has no fallback
// to rebuild it, so the page answers 404 until the next deploy.
test("no route turns dynamicParams off", () => {
  const offenders = pageFiles
    .filter(({ source }) =>
      /export\s+const\s+dynamicParams\s*(?::\s*\w+\s*)?=\s*false/.test(source)
    )
    .map(({ file }) => file)

  assert.deepEqual(offenders, [])
})

test("static slug pages prerender their slugs and send unknown ones to notFound", () => {
  STATIC_SLUG_PAGES.forEach((file) => {
    const page = pageFiles.find((candidate) => candidate.file === file)

    assert.ok(page, `${file} is missing`)
    assert.match(page.source, /export const generateStaticParams/)
    assert.match(page.source, /if \(!\w+\) notFound\(\)/)
  })
})
