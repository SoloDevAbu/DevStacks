import { z } from "zod"
import type { RequestedWeek } from "@/utils/launches/paid-week"
import { getISOWeek, getISOWeekRange } from "@/utils/iso-weeks"

// Kept apart from paid-week.ts, which browser code imports, so zod stays out of those pages.
const requestedWeekMetadataSchema = z.object({
  requestedWeek: z.object({
    year: z.number().int().min(2024).max(2100),
    week: z.number().int().min(1).max(53),
  }),
})

const isRealWeek = ({ year, week }: RequestedWeek): boolean => {
  const { isoYear, isoWeek } = getISOWeek(getISOWeekRange(year, week).startDate)
  return isoYear === year && isoWeek === week
}

// Payments created before weeks were bookable have no requestedWeek, so anything unreadable
// means "no week was asked for" rather than an error.
export const parseRequestedWeek = (
  metadata: string | null | undefined
): RequestedWeek | null => {
  if (!metadata) return null
  try {
    const parsed = requestedWeekMetadataSchema.safeParse(JSON.parse(metadata))
    if (!parsed.success) return null
    const { requestedWeek } = parsed.data
    return isRealWeek(requestedWeek) ? requestedWeek : null
  } catch {
    return null
  }
}
