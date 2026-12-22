const REFUND_EXCEPTIONS =
  "except for duplicate charges, our mistakes or where the law requires one"

// Shown before payment, so it stays apart from the full policy in constants/refund.ts, which would
// otherwise be sent to the browser with every plan dialog.
export const LISTING_REFUND_RULE = `Full refund any time before your launch goes live. No refund after that, ${REFUND_EXCEPTIONS}.`

export const LIVE_LISTING_REFUND_RULE = `This listing is already live, so its paid features start at once and the payment can't be refunded, ${REFUND_EXCEPTIONS}.`
