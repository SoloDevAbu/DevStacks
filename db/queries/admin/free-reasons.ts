import { db } from "@/db"
import { freeLaunchReasons, users } from "@/db/schema"
import { ADMIN_PAGE_SIZE } from "@/constants/moderation"
import type { FreeReason } from "@/constants/free-reason"
import { count, desc, eq, isNotNull, sql } from "drizzle-orm"

export const getAdminFreeReasons = async ({
  page = 1,
  pageSize = ADMIN_PAGE_SIZE,
}: { page?: number; pageSize?: number } = {}) => {
  const reason = sql<FreeReason>`unnest(${freeLaunchReasons.reasons})`
  const [rows, [totals], picked] = await Promise.all([
    db
      .select({
        id: freeLaunchReasons.id,
        reasons: freeLaunchReasons.reasons,
        details: freeLaunchReasons.details,
        answeredAt: freeLaunchReasons.answeredAt,
        userName: users.name,
        userEmail: users.email,
      })
      .from(freeLaunchReasons)
      .innerJoin(users, eq(users.id, freeLaunchReasons.userId))
      .where(isNotNull(freeLaunchReasons.answeredAt))
      .orderBy(desc(freeLaunchReasons.answeredAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({
        asked: count(),
        answered: count(freeLaunchReasons.answeredAt),
      })
      .from(freeLaunchReasons),
    db
      .select({ reason, value: count() })
      .from(freeLaunchReasons)
      .groupBy(sql`1`),
  ])

  return {
    rows,
    asked: totals?.asked ?? 0,
    answered: totals?.answered ?? 0,
    countByReason: new Map(picked.map((row) => [row.reason, row.value])),
  }
}
