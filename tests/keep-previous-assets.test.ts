import test, { type TestContext } from "node:test"
import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { DEPLOY_ASSETS } from "@/constants/deploy-assets"
import {
  isSafeAssetPath,
  keepPreviousAssets,
  parseManifest,
  selectFilesToKeep,
  type DeployAssets,
} from "@/scripts/keep-previous-assets"

const ORIGIN = "https://www.launchnests.com"
const NOW = Date.UTC(2026, 11, 24)
const DAY_MS = 24 * 60 * 60 * 1000
const NEW_FILE = "/_next/static/chunks/new.js"
const OLD_FILE = "/_next/static/chunks/old.js"
const OLDER_FILE = "/_next/static/media/older.woff2"

const js = (body: string) =>
  new Response(body, { headers: { "content-type": "text/javascript" } })
const html = (status: number) =>
  new Response("<html>", { status, headers: { "content-type": "text/html" } })

type Answer = () => Response | Promise<Response>

const setUp = async (t: TestContext, live: Record<string, Answer>) => {
  t.mock.method(console, "warn", () => undefined)
  const root = await mkdtemp(path.join(tmpdir(), "keep-assets-"))
  t.after(() => rm(root, { recursive: true, force: true }))
  const staticDir = path.join(root, "static")
  const publicDir = path.join(root, "public")
  await mkdir(path.join(staticDir, "chunks"), { recursive: true })
  await mkdir(publicDir)
  await writeFile(path.join(staticDir, "chunks/new.js"), "new")

  const requested: string[] = []
  const run = (totalTimeoutMs?: number) =>
    keepPreviousAssets({
      origin: ORIGIN,
      staticDir,
      publicDir,
      now: NOW,
      totalTimeoutMs,
      fetchFile: async (input, init) => {
        const file = String(input).slice(ORIGIN.length)
        requested.push(file)
        init?.signal?.throwIfAborted()
        return (live[file] ?? (() => html(404)))()
      },
    })
  const read = (file: string) =>
    readFile(path.join(staticDir, file.slice("/_next/static/".length)), "utf8")
  const manifest = async () =>
    JSON.parse(
      await readFile(path.join(publicDir, DEPLOY_ASSETS.MANIFEST_FILE), "utf8")
    ) as DeployAssets

  return { requested, run, read, manifest }
}

const liveManifest = (assets: unknown) => ({
  [`/${DEPLOY_ASSETS.MANIFEST_FILE}`]: () => Response.json(assets),
})

test("files of the live build and recent builds are kept and listed", async (t) => {
  const { run, read, manifest } = await setUp(t, {
    ...liveManifest({
      current: [OLD_FILE, NEW_FILE],
      previous: { [OLDER_FILE]: NOW - 3 * DAY_MS },
    }),
    [OLD_FILE]: () => js("old"),
    [OLDER_FILE]: () =>
      new Response("font", { headers: { "content-type": "font/woff2" } }),
  })

  assert.deepEqual(await run(), { current: 1, wanted: 2, kept: 2 })
  assert.equal(await read(OLD_FILE), "old")
  assert.equal(await read(OLDER_FILE), "font")
  assert.equal(await read(NEW_FILE), "new")
  assert.deepEqual(await manifest(), {
    current: [NEW_FILE],
    previous: { [OLD_FILE]: NOW, [OLDER_FILE]: NOW - 3 * DAY_MS },
  })
})

test("a file is dropped 8 days after it was last live", () => {
  const live = {
    current: [],
    previous: {
      [OLD_FILE]: NOW - 8 * DAY_MS,
      [OLDER_FILE]: NOW - 8 * DAY_MS - 1,
    },
  }
  assert.deepEqual(selectFilesToKeep(live, new Set(), NOW), [
    { file: OLD_FILE, lastLiveAt: NOW - 8 * DAY_MS },
  ])
})

test("the limit drops the oldest files first", () => {
  const previous = Object.fromEntries(
    Array.from({ length: DEPLOY_ASSETS.MAX_KEPT_FILES }, (_, index) => [
      `/_next/static/chunks/${index}.js`,
      NOW - 1 - index,
    ])
  )
  const kept = selectFilesToKeep(
    { current: [OLD_FILE], previous },
    new Set(),
    NOW
  )
  assert.equal(kept.length, DEPLOY_ASSETS.MAX_KEPT_FILES)
  assert.equal(kept[0].file, OLD_FILE)
  assert.equal(
    kept.some(({ lastLiveAt }) => lastLiveAt === NOW - kept.length),
    false
  )
})

for (const [name, live] of [
  ["is missing", {}],
  ["is not JSON", { "/deploy-assets.json": () => new Response("<html>") }],
  [
    "cannot be reached",
    {
      "/deploy-assets.json": () => {
        throw new Error("connection lost")
      },
    },
  ],
  ["is empty", liveManifest(null)],
  ["has another shape", liveManifest({ current: "x", previous: [1] })],
] as const) {
  test(`the build still gets its own list when the live one ${name}`, async (t) => {
    const { run, manifest } = await setUp(t, live)
    assert.deepEqual(await run(), { current: 1, wanted: 0, kept: 0 })
    assert.deepEqual(await manifest(), { current: [NEW_FILE], previous: {} })
  })
}

for (const [name, answer] of [
  ["a missing file", () => html(404)],
  ["an HTML answer", () => html(200)],
  ["a partial answer", () => new Response("x", { status: 206 })],
  [
    "a network error",
    () => {
      throw new Error("connection lost")
    },
  ],
] as [string, Answer][]) {
  test(`${name} is skipped and the other files are kept`, async (t) => {
    const { run, read, manifest } = await setUp(t, {
      ...liveManifest({ current: [OLD_FILE, OLDER_FILE], previous: {} }),
      [OLD_FILE]: answer,
      [OLDER_FILE]: () => js("older"),
    })
    assert.equal((await run()).kept, 1)
    await assert.rejects(read(OLD_FILE), { code: "ENOENT" })
    assert.deepEqual((await manifest()).previous, { [OLDER_FILE]: NOW })
  })
}

test("a short outage is retried", async (t) => {
  const answers = [html(503), js("old")]
  const { run, requested } = await setUp(t, {
    ...liveManifest({ current: [OLD_FILE], previous: {} }),
    [OLD_FILE]: () => answers.shift()!,
  })
  assert.equal((await run()).kept, 1)
  assert.equal(requested.filter((file) => file === OLD_FILE).length, 2)
})

test("the download stops when the time is up", async (t) => {
  const files = Array.from(
    { length: 200 },
    (_, index) => `/_next/static/chunks/${index}.js`
  )
  const slow = () =>
    new Promise<Response>((resolve) => setTimeout(resolve, 20, js("x")))
  const { run, manifest } = await setUp(t, {
    ...liveManifest({ current: files, previous: {} }),
    ...Object.fromEntries(files.map((file) => [file, slow])),
  })
  const { kept } = await run(60)
  assert.ok(kept < files.length)
  assert.equal(Object.keys((await manifest()).previous).length, kept)
})

test("only plain paths under /_next/static/ are accepted", () => {
  for (const file of [
    "/_next/static/chunks/0-_amx__l~03l.js",
    "/_next/static/chunks/turbopack-06epig.z-a~x1.js",
    "/_next/static/tbT2Ta49ANOlCvp2UlJ7G/_buildManifest.js",
  ]) {
    assert.ok(isSafeAssetPath(file), file)
  }
  for (const file of [
    "/_next/static/../../worker.js",
    "/_next/static/chunks/..",
    "/_next/static/chunks//a.js",
    "/_next/static/chunks/a.js?x=1",
    "/_next/static/chunks/%2e%2e/a.js",
    "/_next/static/chunks\\..\\a.js",
    "/_next/static/",
    "/worker.js",
    "https://example.com/_next/static/a.js",
    42,
  ]) {
    assert.equal(isSafeAssetPath(file), false, String(file))
  }
  assert.deepEqual(
    parseManifest({
      current: [OLD_FILE, "/_next/static/../x.js"],
      previous: { [OLDER_FILE]: "yesterday", "/etc/passwd": NOW },
    }),
    { current: [OLD_FILE], previous: {} }
  )
})
