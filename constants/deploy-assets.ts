// A deploy removes the JS and CSS files of the build before it, but tabs that are still open may load
// more of them. Each live build therefore carries the files of recent builds along.
export const DEPLOY_ASSETS = {
  // Served from the site root, not from /_next/static, where files are cached for a year.
  MANIFEST_FILE: "deploy-assets.json",
  LIVE_BRANCH: "main",
  KEEP_MS: 8 * 24 * 60 * 60 * 1000,
  // Cloudflare's Free plan allows 20,000 files per version.
  MAX_KEPT_FILES: 5_000,
  PARALLEL_DOWNLOADS: 12,
  REQUEST_ATTEMPTS: 3,
  REQUEST_TIMEOUT_MS: 10_000,
  // Cloudflare stops a build after 20 minutes.
  TOTAL_TIMEOUT_MS: 90_000,
} as const
