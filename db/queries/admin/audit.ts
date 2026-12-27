import { db } from "@/db"
import { adminAuditLog, users } from "@/db/schema"
import { count, desc, eq } from "drizzle-orm"
import type { DbClient } from "@/db/queries/listings/check-url"
import type { AdminAuditAction, AdminAuditTarget } from "@/constants/admin"
import { ADMIN_PAGE_SIZE } from "@/constants/moderation"

export const recordAdminAction = async (
  entry: {
    adminId: string
    action: AdminAuditAction
    targetType: AdminAuditTarget
    targetId: string
    metadata?: Record<string, unknown>
  },
  client: DbClient = db
) => {
  await client.insert(adminAuditLog).values(entry)
}

const selectAdminActions = () =>
  db
    .select({
      id: adminAuditLog.id,
      action: adminAuditLog.action,
      targetType: adminAuditLog.targetType,
      targetId: adminAuditLog.targetId,
      metadata: adminAuditLog.metadata,
      createdAt: adminAuditLog.createdAt,
      adminEmail: users.email,
      adminName: users.name,
    })
    .from(adminAuditLog)
    .innerJoin(users, eq(adminAuditLog.adminId, users.id))
    .orderBy(desc(adminAuditLog.createdAt))

// Without the total, which only the paged audit log needs.
export const getRecentAdminActions = (limit: number) =>
  selectAdminActions().limit(limit)

export const getAdminAuditLog = async ({
  page = 1,
  pageSize = ADMIN_PAGE_SIZE,
}: { page?: number; pageSize?: number } = {}) => {
  const [rows, [total]] = await Promise.all([
    selectAdminActions()
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ value: count() }).from(adminAuditLog),
  ])
  return { rows, total: total?.value ?? 0 }
}

export type AdminAuditRow = Awaited<
  ReturnType<typeof getAdminAuditLog>
>["rows"][number]
