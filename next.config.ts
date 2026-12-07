import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  images: {
    // Workers has no image optimizer binding here, so /_next/image only proxied the original
    // file through an extra worker request. Images are served directly instead.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
      {
        protocol: "https",
        hostname: "**.neon.tech",
      },
      {
        protocol: "https",
        hostname: "**.amazonaws.com",
      },
    ],
  },
  redirects: async () => [
    {
      source: "/api/md/_catalog",
      destination: "/api/md/catalog",
      permanent: true,
    },
    {
      source: "/tools/-c6c56e",
      destination: "/tools",
      permanent: true,
    },
    // HOL Guard was relisted as a tool; the old product URL still gets most of its traffic.
    {
      source: "/products/hol-guard",
      destination: "/tools/hol-guard-42ee1f",
      permanent: true,
    },
    {
      source: "/developer-tools-directory",
      destination: "/tools",
      permanent: true,
    },
    {
      source: "/discover/daily-launches",
      destination: "/",
      permanent: true,
    },
    {
      source: "/discover/new-rising",
      destination: "/trending",
      permanent: true,
    },
    {
      source: "/discover/rising-tools",
      destination: "/tools",
      permanent: true,
    },
    {
      source: "/discover/rising-products",
      destination: "/products",
      permanent: true,
    },
    {
      source: "/discover/recently-added",
      destination: "/products",
      permanent: true,
    },
    {
      source: "/discover",
      destination: "/",
      permanent: true,
    },
    {
      source: "/discover/weekly-launches",
      destination: "/",
      permanent: true,
    },
    {
      source: "/showcase",
      destination: "/submit?type=product",
      permanent: true,
    },
    {
      source: "/checkout/success",
      destination: "/",
      permanent: false,
    },
    {
      source: "/opengraph-image",
      destination: "/og-image.png",
      permanent: true,
    },
    {
      source: "/opengraph-image.png",
      destination: "/og-image.png",
      permanent: true,
    },
    {
      source: "/twitter-image",
      destination: "/og-image.png",
      permanent: true,
    },
    {
      source: "/twitter-image.png",
      destination: "/og-image.png",
      permanent: true,
    },
  ],
  headers: async () => [
    {
      source: "/(.*)",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-DNS-Prefetch-Control", value: "on" },
        {
          key: "Permissions-Policy",
          value: "camera=(), microphone=(), geolocation=()",
        },
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ],
    },
    {
      source: "/(llms.txt|llms-full.txt|openapi.json)",
      headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }],
    },
  ],
}

export default nextConfig
