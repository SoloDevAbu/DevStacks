import { NextResponse } from "next/server"
import { SITE_CONFIG } from "@/constants/site"
import { getPublicUpcomingItemBySlug } from "@/lib/launches/upcoming-api"

export const revalidate = 900

export const GET = async (
  _request: Request,
  props: { params: Promise<{ slug: string }> }
) => {
  const { slug } = await props.params
  const item = await getPublicUpcomingItemBySlug(slug)

  if (!item) {
    return NextResponse.json(
      {
        type: `${SITE_CONFIG.url}/errors/not-found`,
        title: "Upcoming Launch Not Found",
        status: 404,
        detail: `Approved upcoming launch '${slug}' was not found.`,
      },
      {
        status: 404,
        headers: {
          "Content-Type": "application/problem+json",
        },
      }
    )
  }

  return NextResponse.json(
    { data: item },
    {
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=900",
      },
    }
  )
}
