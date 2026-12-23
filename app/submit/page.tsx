import { Suspense } from "react"
import type { Metadata } from "next"
import { SubmitContent } from "@/components/submit/submit-content"
import { SubmitGuide } from "@/components/submit/submit-guide"
import { ROUTES } from "@/constants/routes"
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
import { buildSocialMetadata } from "@/utils/seo"

const PAGE_URL = `${SITE_CONFIG.url}${ROUTES.SUBMIT}`
const PAGE_TITLE = "Submit Your Product or Developer Tool for Free"
const PAGE_DESCRIPTION = `Submit your SaaS, app or developer tool to ${SITE_CONFIG.name}. Free launches run for a week, and your link is dofollow while our badge is live on your site.`

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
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
    canonical: PAGE_URL,
  },
  ...buildSocialMetadata({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
  }),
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

  const breadcrumbs = breadcrumbSchema([
    { name: "Home", url: SITE_CONFIG.url },
    { name: "New Launch", url: PAGE_URL },
  ])

  const faqs = faqSchema(SUBMISSION_FAQS)

  const howTo = howToSchema({
    name: `How to launch a product or developer tool on ${SITE_CONFIG.name}`,
    url: PAGE_URL,
    steps: SUBMISSION_STEPS.map((step) => ({
      name: step.title,
      text: step.description,
    })),
  })

  const webPage = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${PAGE_URL}#webpage`,
    name: `${PAGE_TITLE} | ${SITE_CONFIG.name}`,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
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
      {/* The form is min-h-full: without its own wrapper it fills the page and pushes the guide past the footer. */}
      <div>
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
      </div>
      <SubmitGuide />
    </>
  )
}

export default SubmitPage
