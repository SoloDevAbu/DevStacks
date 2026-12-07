import { NextResponse } from "next/server"
import { getGlossaryTerm } from "@/constants/glossary"
import { LAUNCH_DIRECTORIES } from "@/constants/launch-directories"
import { ROUTES } from "@/constants/routes"
import { loadLatestDirectoryChecks } from "@/lib/directories/latest-checks"
import { createMarkdownResponse } from "@/lib/seo/markdown-twins"
import { summarizeDirectoryChecks } from "@/utils/directories/summary"
import {
  buildDofollowDirectorySection,
  buildGlossaryTermMarkdown,
} from "@/utils/glossary"
import { toAbsoluteUrl } from "@/utils/urls"

interface RouteProps {
  params: Promise<{ slug: string }>
}

export const revalidate = 86400

export const GET = async (_req: Request, props: RouteProps) => {
  const { slug } = await props.params
  const term = getGlossaryTerm(slug)
  if (!term) return new NextResponse("Glossary Term Not Found", { status: 404 })

  const extraSections =
    term.slug === "dofollow-link"
      ? [
          buildDofollowDirectorySection(
            summarizeDirectoryChecks(
              LAUNCH_DIRECTORIES,
              await loadLatestDirectoryChecks()
            )
          ),
        ]
      : []

  return createMarkdownResponse(
    buildGlossaryTermMarkdown(term, extraSections),
    toAbsoluteUrl(ROUTES.GLOSSARY_TERM(term.slug))
  )
}
