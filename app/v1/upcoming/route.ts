import { NextResponse } from "next/server"
import { SITE_CONFIG } from "@/constants/site"
import { getPublicUpcomingSchedule } from "@/lib/launches/upcoming-api"

export const revalidate = 900

export const GET = async (request: Request) => {
  const { searchParams } = new URL(request.url)
  const rawYear = searchParams.get("year")
  const rawWeek = searchParams.get("week")

  if ((rawYear && !rawWeek) || (!rawYear && rawWeek)) {
    return NextResponse.json(
      {
        type: `${SITE_CONFIG.url}/errors/bad-request`,
        title: "Invalid Week Filter",
        status: 400,
        detail: "Both year and week query parameters must be provided together.",
      },
      { status: 400, headers: { "Content-Type": "application/problem+json" } }
    )
  }

  let year: number | undefined
  let week: number | undefined
  if (rawYear && rawWeek) {
    year = Number(rawYear)
    week = Number(rawWeek)
    if (!Number.isInteger(year) || !Number.isInteger(week) || week < 1 || week > 53) {
      return NextResponse.json(
        {
          type: `${SITE_CONFIG.url}/errors/bad-request`,
          title: "Invalid Week Filter",
          status: 400,
          detail: "year must be an integer and week must be between 1 and 53.",
        },
        { status: 400, headers: { "Content-Type": "application/problem+json" } }
      )
    }
  }

  const data = await getPublicUpcomingSchedule({ year, week })
  if (!data) {
    return NextResponse.json(
      {
        type: `${SITE_CONFIG.url}/errors/bad-request`,
        title: "Week Is Not Upcoming",
        status: 400,
        detail: "Only strictly future launch weeks are available on /v1/upcoming.",
      },
      { status: 400, headers: { "Content-Type": "application/problem+json" } }
    )
  }

  return NextResponse.json(
    { data },
    {
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=900",
      },
    }
  )
}
