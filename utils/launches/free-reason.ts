import { FREE_REASON_ASK_EVERY_DAYS } from "@/constants/free-reason"

const DAY_MS = 24 * 60 * 60 * 1000

export const getFreeReasonCutoff = (now: Date): Date =>
  new Date(now.getTime() - FREE_REASON_ASK_EVERY_DAYS * DAY_MS)
