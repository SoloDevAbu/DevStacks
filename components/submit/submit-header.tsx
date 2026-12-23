import { PageHeader } from "@/components/shared/page-header"
import { AI_PROMPTS } from "@/lib/prompts"

// Rendered by the page, outside the form's Suspense boundary, so the headline paints first.
export const SubmitHeader = () => (
  <PageHeader
    heading="Launch Your Product or Dev Tool for Free"
    description="List your product, app or developer tool for the developer ecosystem and AI models to discover."
    aiPrompt={AI_PROMPTS.submit}
  />
)
