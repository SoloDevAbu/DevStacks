import assert from "node:assert/strict"
import test from "node:test"

process.env.NEXT_PUBLIC_SITE_URL = "https://preview.example.test"

test("previews and local builds load the original logo", async () => {
  const { getLogoSources, getLogoThumbnailUrl } = await import("@/utils/images")
  const logoUrl =
    "https://example.supabase.co/storage/v1/object/public/launchnests-media/logos/user/logo.png"
  assert.equal(getLogoThumbnailUrl(logoUrl), logoUrl)
  assert.deepEqual(getLogoSources(logoUrl), [logoUrl])
})
