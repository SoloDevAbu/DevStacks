import { and, eq } from "drizzle-orm"
import { db } from "@/db"
import { launches, products, tools } from "@/db/schema"
import {
  LaunchSlotError,
  resolveAndValidateLaunchSlot,
} from "@/db/queries/launches/book"
import { lockListing } from "@/db/queries/payments/settle-listing"
import { LAUNCH_STATUS, type LaunchItemType } from "@/constants/launches"
import { SUBMISSION_STATUS } from "@/constants/moderation"

// Turns a listing that awaits payment into a normal free launch. The listing is locked first, as a
// payment does, so whichever comes second sees what the other one did.
export const bookFreeWeek = ({
  itemType,
  itemId,
  userId,
  launchYear,
  launchWeek,
}: {
  itemType: LaunchItemType
  itemId: string
  userId: string
  launchYear: number
  launchWeek: number
}) =>
  db.transaction(async (tx) => {
    const listing = await lockListing(tx, { itemType, itemId })
    if (!listing || listing.isDeleted || listing.submitterId !== userId) {
      throw new LaunchSlotError("Listing not found or not owned by you.", 404)
    }

    const isThisLaunch =
      itemType === "tool"
        ? eq(launches.toolId, itemId)
        : eq(launches.productId, itemId)
    const [held] = await tx
      .select({ id: launches.id })
      .from(launches)
      .where(
        and(isThisLaunch, eq(launches.launchStatus, LAUNCH_STATUS.CANCELLED))
      )
    if (!held || listing.status !== SUBMISSION_STATUS.PENDING) {
      throw new LaunchSlotError("This listing is not waiting for payment.", 409)
    }

    const slot = await resolveAndValidateLaunchSlot({
      launchYear,
      launchWeek,
      submitterId: userId,
      requireExplicitSlot: true,
      client: tx,
    })
    const updatedAt = new Date()
    await tx
      .update(launches)
      .set({
        isoYear: slot.launchYear,
        isoWeek: slot.launchWeek,
        startDate: slot.startDate,
        endDate: slot.endDate,
        launchStatus: slot.launchStatus,
        updatedAt,
      })
      .where(eq(launches.id, held.id))

    const table = itemType === "tool" ? tools : products
    await tx
      .update(table)
      .set({
        launchYear: slot.launchYear,
        launchWeek: slot.launchWeek,
        launchDate: slot.startDate,
        updatedAt,
      })
      .where(eq(table.id, itemId))
  })
