export const REFUND_EXCEPTIONS =
  "except for duplicate charges, our mistakes or where the law requires one"

export const LAUNCH_GOES_LIVE_RULE =
  "Once approved, a launch goes live when its launch week starts, on Monday at 00:00 UTC, or at once if that week has already started."

// Shown before payment, next to a link to the full policy in constants/refund.ts, which would otherwise
// be sent to the browser with every plan dialog.
export const LISTING_REFUND_NOTE =
  "Refunds are for duplicate charges, our mistakes or where the law requires one."

export const LIVE_LISTING_NOTE =
  "This listing is already live, so its paid features start at once."

export const REJECTED_LISTING_REFUND =
  "we refund what you paid, minus any GST, other tax or fees that the payment provider keeps"

export const LISTING_REFUND_RULE = `Once you submit a listing with a paid plan, there is no refund, ${REFUND_EXCEPTIONS}. If we reject the listing, ${REJECTED_LISTING_REFUND}.`
