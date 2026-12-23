import { BADGE_IMAGE_CACHE } from "@/constants/badges"

const { FRESH_SECONDS, STALE_SECONDS } = BADGE_IMAGE_CACHE

export const BADGE_IMAGE_CACHE_CONTROL = `public, max-age=${FRESH_SECONDS}, stale-while-revalidate=${STALE_SECONDS}`

type ImageCache = Pick<Cache, "match" | "put">

// Only Cloudflare Workers has a default cache; in `next dev` every request draws the image.
const getSharedCache = (): ImageCache | undefined =>
  (globalThis as unknown as { caches?: { default?: ImageCache } }).caches
    ?.default

// Only the parameters the image depends on, so extra ones can't force a new database read.
export const getBadgeImageCacheKey = (requestUrl: string) => {
  const url = new URL(requestUrl)
  const params = new URLSearchParams()
  for (const name of ["style", "type"]) {
    const value = url.searchParams.get(name)
    if (value) params.set(name, value)
  }
  url.search = params.toString()
  url.hash = ""
  return url.toString()
}

// Cloudflare does not cache a Worker's own response from its Cache-Control header, so the image is
// stored through the Cache API. That cache drops a copy once max-age passes and never serves it
// stale, which keeps an old rank from outliving BADGE_IMAGE_CACHE.
export const withBadgeImageCache = async (
  key: string,
  render: () => Promise<Response>,
  runAfterResponse: (task: () => Promise<void>) => void,
  cache = getSharedCache()
): Promise<Response> => {
  const cached = await cache?.match(key).catch(() => undefined)
  if (cached) return new Response(cached.body, cached)

  const response = await render()
  if (cache && response.ok) {
    const copy = response.clone()
    runAfterResponse(() =>
      cache
        .put(key, copy)
        .catch((error: unknown) =>
          console.error("[BadgeImage] cache put failed:", error)
        )
    )
  }
  return response
}
