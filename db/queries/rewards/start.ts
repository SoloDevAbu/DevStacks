import { db } from "@/db"
import { rewardProgram } from "@/db/schema"
import type { DbClient } from "@/db/queries/listings/check-url"
import { getISOWeek, getISOWeekRange, shiftWeek } from "@/utils/iso-weeks"

const PROGRAM_ID = 1
const MONDAY = 1

const getWeekStart = (now: Date, weeksAhead: number): Date => {
  const { isoYear, isoWeek } = getISOWeek(now)
  const { year, week } = shiftWeek(isoYear, isoWeek, weeksAhead)
  return getISOWeekRange(year, week).startDate
}

// Previews run no weekly job, so rewards are always on where payments are in test mode.
const isAlwaysOn = () => process.env.DODO_PAYMENTS_ENVIRONMENT === "test_mode"

// The Monday rewards start, or null once they are running.
export const getRewardsStart = async (
  client: DbClient = db,
  now: Date = new Date()
): Promise<Date | null> => {
  if (isAlwaysOn()) return null
  const [program] = await client
    .select({ startsAt: rewardProgram.startsAt })
    .from(rewardProgram)
    .limit(1)
  const startsAt = program?.startsAt ?? getWeekStart(now, 1)
  return startsAt > now ? startsAt : null
}

// For public pages, which must render even when the start can't be read.
export const getRewardsStartOrNull = async (): Promise<Date | null> => {
  try {
    return await getRewardsStart()
  } catch (error) {
    console.error("[Rewards] Reading the start date failed:", error)
    return null
  }
}

// Called by the Monday rollover. Its first run after rewards go live starts them for everyone at the
// beginning of a week, and later runs change nothing.
export const startRewards = async (now: Date = new Date()): Promise<void> => {
  if (now.getUTCDay() !== MONDAY) return
  try {
    await db
      .insert(rewardProgram)
      .values({ id: PROGRAM_ID, startsAt: getWeekStart(now, 0) })
      .onConflictDoNothing()
  } catch (error) {
    console.error("[Rewards] Starting rewards failed:", error)
  }
}
