import { db } from "@/db"
import { products, tools } from "@/db/schema"
import { isAwaitingPayment } from "@/db/queries/launches/awaiting-payment"
import {
  LaunchSlotError,
  resolveTargetLaunchWeek,
} from "@/db/queries/launches/book"
import { getUnpaidRequestedWeek } from "@/db/queries/payments"
import type { DbClient } from "@/db/queries/listings/check-url"
import { isPubliclyVisible } from "@/lib/catalog/visibility"
import type { LaunchItemType } from "@/constants/launches"
import { SUBMISSION_STATUS } from "@/constants/moderation"
import { PLANS, type Tier } from "@/constants/plans"
import { isTierUpgrade, type RequestedWeek } from "@/utils/launches/paid-week"
import {
  getBookedWeek,
  getPaidLaunchWeek,
  getSavedWeek,
  isBookableWeek,
  isSameWeek,
} from "@/utils/launches/week-choice"
import { and, eq } from "drizzle-orm"

// Checks that a maker may buy a plan for a listing, before any money or pack launch is taken, and
// returns the week the listing should move to. Null keeps its own week. Without a listing, only the
// week is checked.
export const resolveListingPurchase = async ({
  userId,
  itemType,
  itemId,
  tier,
  launchYear,
  launchWeek,
  client = db,
}: {
  userId: string
  itemType?: LaunchItemType
  itemId?: string
  tier: Tier
  launchYear?: number
  launchWeek?: number
  client?: DbClient
}): Promise<RequestedWeek | null> => {
  let requestedWeek: RequestedWeek | null = null
  let bookedWeek: RequestedWeek | null = null

  if (itemId && itemType) {
    const table = itemType === "tool" ? tools : products
    const [listing] = await client
      .select({
        submitterId: table.submitterId,
        status: table.status,
        isDeleted: table.isDeleted,
        tier: table.tier,
        launchYear: table.launchYear,
        launchWeek: table.launchWeek,
        awaitingPayment: isAwaitingPayment(itemType),
      })
      .from(table)
      .where(and(eq(table.id, itemId), eq(table.isDeleted, false)))
      .limit(1)

    if (!listing || listing.submitterId !== userId) {
      const itemLabel = itemType === "tool" ? "Tool" : "Product"
      throw new LaunchSlotError(`${itemLabel} not found or not owned by you`, 403)
    }
    if (listing.status === SUBMISSION_STATUS.REJECTED) {
      throw new LaunchSlotError("Cannot upgrade a rejected listing.", 400)
    }
    if (!isTierUpgrade(listing.tier, tier)) {
      throw new LaunchSlotError(
        `This ${itemType} is already on the ${PLANS[listing.tier].name} plan.`,
        400
      )
    }

    const isLive = isPubliclyVisible(listing)
    bookedWeek = getBookedWeek(listing)

    // A live listing keeps its week after payment, so say so before taking the money.
    if (launchWeek && isLive) {
      throw new LaunchSlotError(
        "This listing is already live, so its launch week can't change. Upgrade without choosing a week.",
        400
      )
    }

    // An unpaid listing may be parked in a week the buyer never picked, and the dashboard and
    // pricing upgrades don't ask for one, so the choice from the abandoned checkout still counts.
    if (!launchWeek && !isLive) {
      const earlierChoice = await getUnpaidRequestedWeek(
        { itemType, itemId },
        client
      )
      if (isBookableWeek(earlierChoice)) {
        requestedWeek = earlierChoice
      } else if (listing.awaitingPayment) {
        requestedWeek = getPaidLaunchWeek({ saved: getSavedWeek(listing) })
      }
    }
  }

  if (launchYear && launchWeek) {
    const wantedWeek = { year: launchYear, week: launchWeek }
    // An upgrade may keep the week it is booked in after booking for that week closes.
    if (!isSameWeek(wantedWeek, bookedWeek)) {
      resolveTargetLaunchWeek({ launchYear, launchWeek })
    }
    requestedWeek = wantedWeek
  }
  return requestedWeek
}
