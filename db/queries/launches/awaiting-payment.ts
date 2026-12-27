import { and, eq, exists, sql } from "drizzle-orm"
import { db } from "@/db"
import { launches, products, tools } from "@/db/schema"
import { LAUNCH_STATUS, type LaunchItemType } from "@/constants/launches"

export class AwaitingPaymentError extends Error {
  constructor() {
    super(
      "This listing is waiting for payment. It can be approved once its maker pays or books a free week."
    )
    this.name = "AwaitingPaymentError"
  }
}

// True while a listing created by "Pay & launch" has neither been paid for nor booked for free.
export const isAwaitingPayment = (
  itemType: LaunchItemType,
  client: Pick<typeof db, "select"> = db
) => {
  const [owner, listingId] =
    itemType === "tool"
      ? [launches.toolId, tools.id]
      : [launches.productId, products.id]
  return sql<boolean>`${exists(
    client
      .select({ id: launches.id })
      .from(launches)
      .where(
        and(
          eq(owner, listingId),
          eq(launches.launchStatus, LAUNCH_STATUS.CANCELLED)
        )
      )
  )}`
}
