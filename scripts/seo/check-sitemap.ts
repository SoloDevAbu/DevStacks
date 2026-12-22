import { setTimeout as sleep } from "node:timers/promises"
import {
  findSitemapPageProblems,
  isTransientResponse,
  parseSitemapUrls,
} from "./lib/sitemap-rules"

const DEFAULT_BASE_URL = "https://www.launchnests.com"
const CONCURRENCY = 3
const TIMEOUT_MS = 30_000
const PROGRESS_EVERY = 100

// The Worker answers 503, or cuts the page short, when uncached renders exceed its CPU budget. That
// passes once the load drops, so only a problem that outlasts these waits is reported.
const RETRY_DELAYS_MS = [5_000, 20_000]

// The Worker only edge-caches URLs without unknown parameters, so this one makes every request
// reach the app instead of a stale copy that can hide a 404.
const CACHE_BYPASS_PARAM = "sitemap-check"

// Usage: npm run seo:sitemap -- [base URL] [path prefix]
const [baseUrl = DEFAULT_BASE_URL, pathPrefix = "/"] = process.argv.slice(2)
const runId = String(Date.now())

interface PageResult {
  problems: string[]
  isTransient: boolean
}

interface FailedPage {
  url: string
  problems: string[]
}

const request = (url: string) => {
  const { pathname, search } = new URL(url)
  const target = new URL(`${pathname}${search}`, baseUrl)
  target.searchParams.set(CACHE_BYPASS_PARAM, runId)

  return fetch(target, {
    redirect: "manual",
    headers: {
      Accept: "text/html",
      "User-Agent": "LaunchNestsSitemapCheck/1.0",
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
}

const checkOnce = async (url: string): Promise<PageResult> => {
  try {
    const response = await request(url)
    const page = {
      url,
      status: response.status,
      location: response.headers.get("location"),
      robotsHeader: response.headers.get("x-robots-tag"),
      html: await response.text(),
    }
    return {
      problems: findSitemapPageProblems(page),
      isTransient: isTransientResponse(page),
    }
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    return { problems: [`request failed: ${reason}`], isTransient: true }
  }
}

const checkPage = async (url: string) => {
  let result = await checkOnce(url)
  const wasRetried = result.isTransient

  for (const delay of RETRY_DELAYS_MS) {
    if (!result.isTransient) break
    await sleep(delay)
    result = await checkOnce(url)
  }
  return { problems: result.problems, wasRetried }
}

const loadSitemapUrls = async (): Promise<string[]> => {
  const response = await request(new URL("/sitemap.xml", baseUrl).href)
  if (response.status !== 200) {
    throw new Error(`${baseUrl}/sitemap.xml answered ${response.status}`)
  }
  const urls = parseSitemapUrls(await response.text()).filter((url) =>
    new URL(url).pathname.startsWith(pathPrefix)
  )
  if (urls.length === 0) {
    throw new Error(`${baseUrl}/sitemap.xml lists no URL under ${pathPrefix}`)
  }
  return urls
}

const checkAll = async (urls: readonly string[]) => {
  const failed: FailedPage[] = []
  const queue = urls.values()
  let done = 0
  let retried = 0

  const work = async () => {
    for (const url of queue) {
      const { problems, wasRetried } = await checkPage(url)
      if (problems.length > 0) failed.push({ url, problems })
      if (wasRetried) retried += 1
      done += 1
      if (done % PROGRESS_EVERY === 0) console.log(`${done}/${urls.length}`)
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, work))
  return { failed, retried }
}

const main = async () => {
  const urls = await loadSitemapUrls()
  console.log(`Checking ${urls.length} sitemap URLs on ${baseUrl}`)

  const { failed, retried } = await checkAll(urls)
  failed
    .sort((a, b) => a.url.localeCompare(b.url))
    .forEach(({ url, problems }) =>
      console.log(`${url}\n  ${problems.join("\n  ")}`)
    )

  console.log(
    `${urls.length - failed.length} passed, ${failed.length} failed, ${retried} needed a retry`
  )
  if (failed.length > 0) process.exitCode = 1
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
