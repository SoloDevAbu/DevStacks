// Runs after `next build` for the live site. Downloads the JS and CSS files of recent builds from the
// live site into this build, so tabs opened before the deploy keep working. A problem here is logged
// and never fails the build.
import { mkdir, readdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { DEPLOY_ASSETS } from "../constants/deploy-assets"
import { STATIC_ASSET_PREFIX } from "../constants/edge-cache"
import { SITE_CONFIG } from "../constants/site"

// `current` holds the files of the build that wrote the manifest. `previous` holds the older files it
// carries along, with the time they were last part of the live build.
export interface DeployAssets {
  current: string[]
  previous: Record<string, number>
}

interface KeptFile {
  file: string
  lastLiveAt: number
}

interface KeepOptions {
  origin: string
  staticDir: string
  publicDir: string
  now?: number
  fetchFile?: typeof fetch
  totalTimeoutMs?: number
}

const SAFE_SEGMENT = /^[\w.~-]+$/

export const isSafeAssetPath = (file: unknown): file is string =>
  typeof file === "string" &&
  file.startsWith(STATIC_ASSET_PREFIX) &&
  file
    .slice(STATIC_ASSET_PREFIX.length)
    .split("/")
    .every(
      (segment) =>
        SAFE_SEGMENT.test(segment) && segment !== "." && segment !== ".."
    )

export const parseManifest = (value: unknown): DeployAssets => {
  const { current, previous } = (value ?? {}) as Partial<
    Record<keyof DeployAssets, unknown>
  >
  return {
    current: Array.isArray(current) ? current.filter(isSafeAssetPath) : [],
    previous: Object.fromEntries(
      Object.entries(previous ?? {}).filter(
        ([file, lastLiveAt]) =>
          isSafeAssetPath(file) && Number.isFinite(lastLiveAt)
      )
    ),
  }
}

// The live build's own files count as live until now. Newest first, so a limit drops the oldest.
export const selectFilesToKeep = (
  live: DeployAssets,
  newFiles: ReadonlySet<string>,
  now: number
): KeptFile[] => {
  const lastLive = new Map(Object.entries(live.previous))
  live.current.forEach((file) => lastLive.set(file, now))
  return [...lastLive]
    .map(([file, lastLiveAt]) => ({ file, lastLiveAt }))
    .filter(
      ({ file, lastLiveAt }) =>
        !newFiles.has(file) && now - lastLiveAt <= DEPLOY_ASSETS.KEEP_MS
    )
    .sort((a, b) => b.lastLiveAt - a.lastLiveAt)
    .slice(0, DEPLOY_ASSETS.MAX_KEPT_FILES)
}

const listStaticFiles = async (staticDir: string) => {
  const entries = await readdir(staticDir, {
    recursive: true,
    withFileTypes: true,
  })
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const relative = path.relative(
        staticDir,
        path.join(entry.parentPath, entry.name)
      )
      return STATIC_ASSET_PREFIX + relative.split(path.sep).join("/")
    })
}

export const keepPreviousAssets = async ({
  origin,
  staticDir,
  publicDir,
  now = Date.now(),
  fetchFile = fetch,
  totalTimeoutMs = DEPLOY_ASSETS.TOTAL_TIMEOUT_MS,
}: KeepOptions) => {
  const deadline = AbortSignal.timeout(totalTimeoutMs)
  // A file that is skipped once is gone for good, so a short network problem gets another try.
  const request = async (file: string, attempt = 1): Promise<Response> => {
    const canRetry =
      attempt < DEPLOY_ASSETS.REQUEST_ATTEMPTS && !deadline.aborted
    try {
      const response = await fetchFile(`${origin}${file}`, {
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.any([
          deadline,
          AbortSignal.timeout(DEPLOY_ASSETS.REQUEST_TIMEOUT_MS),
        ]),
      })
      if (response.status < 500 || !canRetry) return response
    } catch (error) {
      if (!canRetry || deadline.aborted) throw error
    }
    return request(file, attempt + 1)
  }

  const readLiveManifest = async () => {
    try {
      const response = await request(`/${DEPLOY_ASSETS.MANIFEST_FILE}`)
      if (!response.ok) throw new Error(`status ${response.status}`)
      return parseManifest(await response.json())
    } catch (error) {
      console.warn("[KeepAssets] No list of live files, none are kept:", error)
      return parseManifest(null)
    }
  }

  const download = async ({ file }: KeptFile) => {
    try {
      const response = await request(file)
      const contentType = response.headers.get("content-type") ?? "text/html"
      if (response.status !== 200 || contentType.includes("text/html")) {
        throw new Error(`status ${response.status}, ${contentType}`)
      }
      const body = Buffer.from(await response.arrayBuffer())
      const target = path.join(
        staticDir,
        file.slice(STATIC_ASSET_PREFIX.length)
      )
      await mkdir(path.dirname(target), { recursive: true })
      // "wx" fails instead of replacing a file of the new build.
      await writeFile(target, body, { flag: "wx" })
      return true
    } catch (error) {
      if (!deadline.aborted) {
        console.warn(`[KeepAssets] Skipped ${file}:`, error)
      }
      return false
    }
  }

  const current = await listStaticFiles(staticDir)
  const wanted = selectFilesToKeep(
    await readLiveManifest(),
    new Set(current),
    now
  )

  const kept: KeptFile[] = []
  const queue = wanted.values()
  const worker = async () => {
    for (const item of queue) {
      if (deadline.aborted) return
      if (await download(item)) kept.push(item)
    }
  }
  await Promise.all(
    Array.from({ length: DEPLOY_ASSETS.PARALLEL_DOWNLOADS }, worker)
  )

  const manifest: DeployAssets = {
    current,
    previous: Object.fromEntries(
      kept.map(({ file, lastLiveAt }) => [file, lastLiveAt])
    ),
  }
  await writeFile(
    path.join(publicDir, DEPLOY_ASSETS.MANIFEST_FILE),
    JSON.stringify(manifest)
  )
  return { current: current.length, wanted: wanted.length, kept: kept.length }
}

const main = async () => {
  if (process.env.WORKERS_CI_BRANCH !== DEPLOY_ASSETS.LIVE_BRANCH) return
  const startedAt = Date.now()
  try {
    const result = await keepPreviousAssets({
      origin: `https://${SITE_CONFIG.domain}`,
      staticDir: path.resolve(".next/static"),
      publicDir: path.resolve("public"),
    })
    console.log(
      `[KeepAssets] Kept ${result.kept} of ${result.wanted} older files next to ${result.current} new ones in ${Date.now() - startedAt} ms`
    )
  } catch (error) {
    console.error("[KeepAssets] Failed, the build continues:", error)
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  // Exits at once, so an aborted download cannot hold up the build.
  void main().finally(() => process.exit(0))
}
