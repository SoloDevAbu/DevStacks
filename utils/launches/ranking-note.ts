import { PROMOTED_FIRST_RANKED_BY } from "@/constants/rankings"
import { isCompletedWeek } from "@/utils/iso-weeks"

// Ends a sentence about a launch week: paid placement stops counting once the week is over.
export const formatWeekRankingNote = (year: number, week: number): string =>
  isCompletedWeek(year, week)
    ? ", ranked by community votes."
    : `. ${PROMOTED_FIRST_RANKED_BY} community votes.`
