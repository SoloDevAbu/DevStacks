import { Suspense } from "react"
import type { Metadata } from "next"
import { SubmitContent } from "@/components/submit/submit-content"
import { SITE_CONFIG } from "@/constants/site"
import {
  breadcrumbSchema,
  faqSchema,
  howToSchema,
  safeJsonLd,
} from "@/lib/seo/schema"
import { getToolBySlugOrName } from "@/db/queries/tools/get"
import type { BuiltWithToolItem } from "@/components/shared/built-with-tools-input"
import { SubmitHeader } from "@/components/submit/submit-header"
import {
  LAUNCH_TRACKS,
  SUBMISSION_FAQS,
  SUBMISSION_STEPS,
} from "@/constants/submit"
import { Spinner } from "@/components/ui/spinner"

export const metadata: Metadata = {
  title: "Submit a Product or Developer Tool",
  description: `Launch your product, SaaS, developer tool, or API on ${SITE_CONFIG.name} in seconds with AI Autofill. Permanent indexing, verified dofollow backlinks, and structured discovery across Google, ChatGPT, Claude, and Perplexity.`,
  keywords: [
    "submit product",
    "launch product",
    "submit developer tool",
    "launch dev tool",
    "list developer tool",
    "submit API",
    "developer tool directory",
    "devtools submission",
    "promote dev tools",
    "developer platform discovery",
    "ai autofill submit",
    "ai product submission",
    "instant saas launch",
  ],
  alternates: {
    canonical: `${SITE_CONFIG.url}/submit`,
  },
  openGraph: {
    title: `New Launch — Submit a Product or Developer Tool | ${SITE_CONFIG.name}`,
    description: `Launch your product, SaaS, developer tool, or API on ${SITE_CONFIG.name} in seconds with AI Autofill. Reach thousands of builders and AI search engines.`,
    type: "website",
    url: `${SITE_CONFIG.url}/submit`,
    siteName: SITE_CONFIG.name,
    images: [
      {
        url: SITE_CONFIG.ogImageUrl,
        width: 1200,
        height: 630,
        alt: `Launch on ${SITE_CONFIG.name}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `New Launch — Submit a Product or Developer Tool | ${SITE_CONFIG.name}`,
    description: `Launch your product, SaaS, developer tool, or API on ${SITE_CONFIG.name} in seconds with AI Autofill.`,
    images: [SITE_CONFIG.ogImageUrl],
  },
  robots: {
    index: true,
    follow: true,
  },
}

type SubmitPageProps = {
  searchParams?: Promise<{
    type?: string
    tool?: string
    toolSlug?: string
    url?: string
  }>
}

const SubmitPage = async (props: SubmitPageProps) => {
  const searchParams = props.searchParams ? await props.searchParams : undefined
  const initialType: "product" | "tool" =
    searchParams?.type === "tool" ? "tool" : "product"
  const toolSlugOrName = searchParams?.tool ?? searchParams?.toolSlug
  const initialUrl = searchParams?.url?.trim() || ""

  let initialTool: BuiltWithToolItem | null = null
  if (toolSlugOrName) {
    const foundTool = await getToolBySlugOrName(toolSlugOrName)
    if (foundTool) {
      initialTool = {
        name: foundTool.name,
        toolSlug: foundTool.slug,
        toolId: foundTool.id,
      }
    } else {
      initialTool = {
        name: toolSlugOrName.trim(),
      }
    }
  }

  const submitUrl = `${SITE_CONFIG.url}/submit`

  const breadcrumbs = breadcrumbSchema([
    { name: "Home", url: SITE_CONFIG.url },
    { name: "New Launch", url: submitUrl },
  ])

  const faqs = faqSchema(SUBMISSION_FAQS)

  const howTo = howToSchema({
    name: `How to launch a product or developer tool on ${SITE_CONFIG.name}`,
    url: submitUrl,
    steps: SUBMISSION_STEPS.map((step) => ({
      name: step.title,
      text: step.description,
    })),
  })

  const webPage = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${submitUrl}#webpage`,
    name: `Submit a Product or Developer Tool | ${SITE_CONFIG.name}`,
    description: `Launch your product, SaaS, developer tool, or API on ${SITE_CONFIG.name} with AI Autofill.`,
    url: submitUrl,
    isPartOf: { "@id": `${SITE_CONFIG.url}/#website` },
    about: [
      {
        "@type": "Thing",
        name: LAUNCH_TRACKS.product.title,
        description: LAUNCH_TRACKS.product.description,
      },
      {
        "@type": "Thing",
        name: LAUNCH_TRACKS.tool.title,
        description: LAUNCH_TRACKS.tool.description,
      },
    ],
  }

  return (
    <>
      <SubmitHeader />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbs) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(faqs) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(howTo) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(webPage) }}
      />
      <Suspense
        fallback={
          <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-slate-50/50 p-12 text-center">
            <Spinner className="size-8 text-slate-400" />
            <p className="text-sm text-slate-500">
              Loading submission studio...
            </p>
          </div>
        }
      >
        <SubmitContent
          initialType={initialType}
          initialTool={initialTool}
          initialUrl={initialUrl}
        />
      </Suspense>
    </>
  )
}

export default SubmitPage
