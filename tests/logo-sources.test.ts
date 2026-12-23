import assert from "node:assert/strict"
import test from "node:test"

process.env.NEXT_PUBLIC_SITE_URL = "https://www.launchnests.com"

const BUCKET_URL =
  "https://example.supabase.co/storage/v1/object/public/launchnests-media"
const LOGO_URL = `${BUCKET_URL}/logos/user/logo.png`
const THUMBNAIL_URL = `/cdn-cgi/image/width=160,height=160,fit=scale-down,format=auto/${LOGO_URL}`
const DUCKDUCKGO_URL = "https://icons.duckduckgo.com/ip3/tool.dev.ico"

const loadImages = () => import("@/utils/images")

test("stored logos get one small size on the live site", async () => {
  const { getLogoThumbnailUrl } = await loadImages()
  assert.equal(getLogoThumbnailUrl(LOGO_URL), THUMBNAIL_URL)
})

test("everything outside the logo folder keeps its address", async () => {
  const { getLogoThumbnailUrl } = await loadImages()
  for (const url of [
    `${BUCKET_URL}/logos/user/logo.svg`,
    `${BUCKET_URL}/logos/user/logo.png?v=2`,
    `${BUCKET_URL}/screenshots/user/shot.png`,
    "https://example.supabase.co/storage/v1/object/public/other/logos/a.png",
    `https://evil.test/?u=${LOGO_URL}`,
    "https://www.google.com/s2/favicons?domain=tool.dev&sz=128",
    "/icon.png",
  ]) {
    assert.equal(getLogoThumbnailUrl(url), url)
  }
})

test("a failed thumbnail falls back to the original file, then the site icon", async () => {
  const { getLogoSources } = await loadImages()
  assert.deepEqual(getLogoSources(` ${LOGO_URL} `, "https://tool.dev"), [
    THUMBNAIL_URL,
    LOGO_URL,
    DUCKDUCKGO_URL,
  ])
  assert.deepEqual(getLogoSources(LOGO_URL), [THUMBNAIL_URL, LOGO_URL])
})

test("a listing without a logo uses its site icons, or none", async () => {
  const { getLogoSources } = await loadImages()
  assert.deepEqual(getLogoSources(null, "https://tool.dev"), [
    "https://www.google.com/s2/favicons?domain=tool.dev&sz=128",
    DUCKDUCKGO_URL,
  ])
  assert.deepEqual(getLogoSources("  ", null), [])
})
