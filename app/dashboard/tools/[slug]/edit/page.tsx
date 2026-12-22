import { loadListingForEdit } from "@/lib/listings/review-summary"
import type { Metadata } from "next"
import { headers } from "next/headers"
import { redirect, notFound } from "next/navigation"
import { auth } from "@/lib/auth"
import { getToolFaqs } from "@/db/queries/faqs/get-faqs"
import { getToolBySlug } from "@/db/queries/tools/get"
import { ToolEditForm } from "@/components/dashboard/tool-edit-form"
import { ROUTES } from "@/constants/routes"
import { SITE_CONFIG } from "@/constants/site"

export const metadata: Metadata = {
  title: `Edit Tool — ${SITE_CONFIG.name}`,
  robots: {
    index: false,
    follow: false,
  },
}

interface ToolEditPageProps {
  params: Promise<{ slug: string }>
}

const ToolEditPage = async ({ params }: ToolEditPageProps) => {
  const { slug } = await params
  const reqHeaders = await headers()
  const session = await auth.api.getSession({
    headers: reqHeaders,
  })

  if (!session?.user?.id) {
    redirect(ROUTES.HOME)
  }

  const tool = await getToolBySlug(slug)

  if (!tool) {
    notFound()
  }

  if (tool.submitterId !== session.user.id) {
    redirect(ROUTES.DASHBOARD_TOOLS)
  }

  const { listing, review } = await loadListingForEdit("tool", {
    ...tool,
    faqs: await getToolFaqs(tool.id),
  })
  return <ToolEditForm tool={listing as any} review={review} />
}

export default ToolEditPage
