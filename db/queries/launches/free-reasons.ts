import { db } from "@/db"
import { freeLaunchReasons, users } from "@/db/schema"
import type { FreeReasonInput } from "@/lib/validation/launch"
import { getFreeReasonCutoff } from "@/utils/launches/free-reason"
import { and, desc, eq, gt } from "drizzle-orm"
import type { DbClient } from "@/db/queries/listings/check-url"

const findRecentAsk = async (client: DbClient, userId: string, now: Date) => {
  const [row] = await client
    .select({
      id: freeLaunchReasons.id,
      answeredAt: freeLaunchReasons.answeredAt,
    })
    .from(freeLaunchReasons)
    .where(
      and(
        eq(freeLaunchReasons.userId, userId),
        gt(freeLaunchReasons.askedAt, getFreeReasonCutoff(now))
      )
    )
    .orderBy(desc(freeLaunchReasons.askedAt))
    .limit(1)
  return row
}

export const canAskFreeReason = async (
  userId: string,
  now: Date = new Date()
): Promise<boolean> => !(await findRecentAsk(db, userId, now))

// Called once when the question is shown, with no answer, and again if the maker answers. Both calls
// land on one row, whichever arrives first, so skipping the question counts as asked too.
export const saveFreeReason = async (
  userId: string,
  { reasons, details }: FreeReasonInput,
  now: Date = new Date()
): Promise<void> => {
  const answer =
    reasons.length > 0 || details
      ? { reasons, details: details || null, answeredAt: now }
      : null

  await db.transaction(async (tx) => {
    // Locking the maker keeps two calls at once from each adding a row.
    await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .for("update")
    const asked = await findRecentAsk(tx, userId, now)
    if (!asked) {
      await tx
        .insert(freeLaunchReasons)
        .values({ userId, askedAt: now, ...answer })
      return
    }
    if (!answer || asked.answeredAt) return
    await tx
      .update(freeLaunchReasons)
      .set(answer)
      .where(eq(freeLaunchReasons.id, asked.id))
  })
}
