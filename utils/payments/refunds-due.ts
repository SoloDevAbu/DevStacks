import { REFUND_DUE_KIND } from "@/constants/payments"
import { z } from "zod"

const refundDueSchema = z.object({
  chargeId: z.string(),
  kind: z.enum([REFUND_DUE_KIND.REFUND, REFUND_DUE_KIND.CHECK]),
  reason: z.string(),
})

export type RefundDue = z.infer<typeof refundDueSchema>

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

const parseMetadata = (metadata: string | null): Record<string, unknown> => {
  try {
    const parsed: unknown = JSON.parse(metadata ?? "")
    return isObject(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

const readDue = ({ refundsDue }: Record<string, unknown>): RefundDue[] =>
  z.array(refundDueSchema).safeParse(refundsDue).data ?? []

const readClosed = ({ refundsClosed }: Record<string, unknown>): string[] =>
  z.array(z.string()).safeParse(refundsClosed).data ?? []

export const parseRefundsDue = (metadata: string | null): RefundDue[] =>
  readDue(parseMetadata(metadata))

// Returns the new metadata, or null when the charge was already closed: Dodo can deliver a charge
// again after its refund, and that must not ask for a second refund.
export const withRefundDue = (
  metadata: string | null,
  due: RefundDue
): string | null => {
  const current = parseMetadata(metadata)
  if (readClosed(current).includes(due.chargeId)) return null
  const others = readDue(current).filter(
    ({ chargeId }) => chargeId !== due.chargeId
  )
  return JSON.stringify({ ...current, refundsDue: [...others, due] })
}

// Returns the new metadata, or null when nothing was due for the charge. The refundsDue key goes
// away with its last entry, because the admin query looks for the key.
export const withRefundClosed = (
  metadata: string | null,
  chargeId: string
): string | null => {
  const { refundsDue, ...rest } = parseMetadata(metadata)
  const due = readDue({ refundsDue })
  const open = due.filter((refund) => refund.chargeId !== chargeId)
  if (open.length === due.length) return null
  return JSON.stringify({
    ...rest,
    refundsClosed: [...readClosed(rest), chargeId],
    ...(open.length > 0 && { refundsDue: open }),
  })
}
