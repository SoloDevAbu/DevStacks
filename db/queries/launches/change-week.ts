import { eq } from "drizzle-orm"
import { db } from "@/db"
import { launches, products, tools } from "@/db/schema"
import {
  LaunchSlotError,
  resolveAndValidateLaunchSlot,
} from "@/db/queries/launches/book"
import {
  lockListing,
  moveLaunchBlog,
  type SettledListing,
} from "@/db/queries/payments/settle-listing"
import { LAUNCH_STATUS, type LaunchItemType } from "@/constants/launches"
import { SUBMISSION_STATUS } from "@/constants/moderation"
import { canChangeLaunchWeek } from "@/utils/launches/week-choice"

export interface ChangedLaunch {
  listing: SettledListing
  blogSlug?: string
}

// Moves a launch that isn't live yet, and books a free week for a listing that awaits payment. The
// listing is locked first, as a payment does, so whichever comes second sees what the other one did.
export const changeLaunchWeek = ({
  itemType,
  itemId,
  userId,
  launchYear,
  launchWeek,
  now = new Date(),
}: {
  itemType: LaunchItemType
  itemId: string
  userId: string
  launchYear: number
  launchWeek: number
  now?: Date
}): Promise<ChangedLaunch> =>
  db.transaction(async (tx) => {
    const ref = { itemType, itemId }
    const listing = await lockListing(tx, ref)
    if (!listing || listing.isDeleted || listing.submitterId !== userId) {
      throw new LaunchSlotError("Listing not found or not owned by you.", 404)
    }

    const [launch] = await tx
      .select({
        id: launches.id,
        launchStatus: launches.launchStatus,
        startDate: launches.startDate,
      })
      .from(launches)
      .where(
        itemType === "tool"
          ? eq(launches.toolId, itemId)
          : eq(launches.productId, itemId)
      )
    const isAwaitingPayment = launch?.launchStatus === LAUNCH_STATUS.CANCELLED
    const canBook = isAwaitingPayment
      ? listing.status === SUBMISSION_STATUS.PENDING
      : canChangeLaunchWeek(listing, now)
    if (!launch || !canBook) {
      throw new LaunchSlotError(
        "The launch week can only be changed before the launch goes live.",
        409
      )
    }

    const slot = await resolveAndValidateLaunchSlot({
      launchYear,
      launchWeek,
      submitterId: userId,
      tier: listing.tier,
      requireExplicitSlot: true,
      isAlreadyWaiting: !isAwaitingPayment && launch.startDate > now,
      now,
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
      .where(eq(launches.id, launch.id))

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

    return {
      listing,
      blogSlug: await moveLaunchBlog(tx, ref, slot.startDate),
    }
  })
