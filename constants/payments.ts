export const REFUND_DUE_KIND = {
  // The buyer was charged and got nothing for it.
  REFUND: "refund",
  // The buyer got something, but may not have wanted to pay for it.
  CHECK: "check",
} as const

export type RefundDueKind =
  (typeof REFUND_DUE_KIND)[keyof typeof REFUND_DUE_KIND]
