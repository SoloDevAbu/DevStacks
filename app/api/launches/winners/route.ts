import { NextResponse } from "next/server"
import { WEEKLY_WINNERS_LIMIT } from "@/constants/rankings"
import { getCachedWeeklyWinners } from "@/lib/launches/weekly-launches"
import {
  formatLaunchWeekDisplay,
  getCurrentWeek,
  shiftWeek,
} from "@/utils/iso-weeks"

export const GET = async () => {
  const { year: currentYear, week: currentWeek } = getCurrentWeek()
  const { year, week } = shiftWeek(currentYear, currentWeek, -1)
  const { weekLabel, dateRange } = formatLaunchWeekDisplay(year, week)

  try {
    const winners = await getCachedWeeklyWinners(
      year,
      week,
      WEEKLY_WINNERS_LIMIT
    )
    return NextResponse.json(
      { year, week, weekLabel, dateRange, winners },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        },
      }
    )
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch previous week winners" },
      { status: 500 }
    )
  }
}
