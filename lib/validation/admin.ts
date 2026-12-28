import { z } from "zod"
import {
  REVIEW_NOTE_MAX_LENGTH,
  REVIEW_NOTE_MIN_LENGTH,
  REVISION_ACTION,
  SUBMISSION_STATUS,
  SUBMISSION_STATUSES,
} from "@/constants/moderation"
import { REWARD_DECISION } from "@/constants/rewards"
import { ADMIN_AD_TARGET_STATUSES } from "@/constants/ads"

const reviewNoteSchema = z
  .string()
  .trim()
  .min(REVIEW_NOTE_MIN_LENGTH, "Give the maker a reason they can act on.")
  .max(REVIEW_NOTE_MAX_LENGTH)

export const adminIdSchema = z.uuid()

export const rewardDecisionSchema = z.object({
  decision: z.enum(REWARD_DECISION),
})

export type RewardDecisionInput = z.infer<typeof rewardDecisionSchema>

export const listingItemTypeSchema = z.enum(["tool", "product"])

const storyRefSchema = z.object({
  itemType: listingItemTypeSchema,
  itemId: z.uuid("Invalid item ID"),
})

// Without `force` a story that is already there is kept, as after an approval.
export const storyRegenerateSchema = storyRefSchema.extend({
  force: z.boolean().default(true),
})

// `version` is the updatedAt of the text the admin read.
export const storyVersionSchema = storyRefSchema.extend({
  version: z.iso.datetime(),
})

export const submissionReviewSchema = z
  .object({
    status: z.enum(SUBMISSION_STATUSES),
    reviewNote: reviewNoteSchema.optional(),
  })
  .refine(
    (value) => value.status !== SUBMISSION_STATUS.REJECTED || Boolean(value.reviewNote),
    { message: "A reason is required when rejecting.", path: ["reviewNote"] }
  )

export const revisionReviewSchema = z
  .object({
    action: z.enum([REVISION_ACTION.APPROVE, REVISION_ACTION.REJECT]),
    reviewNote: reviewNoteSchema.optional(),
  })
  .refine(
    (value) => value.action !== REVISION_ACTION.REJECT || Boolean(value.reviewNote),
    { message: "A reason is required when rejecting.", path: ["reviewNote"] }
  )

export const adStatusUpdateSchema = z.object({
  status: z.enum(ADMIN_AD_TARGET_STATUSES),
})

export const refundMarkCloseSchema = z.object({
  paymentId: z.uuid("Invalid payment ID"),
  chargeId: z.string().min(1).max(200),
})

export type RefundMarkCloseInput = z.infer<typeof refundMarkCloseSchema>
export type StoryRegenerateInput = z.input<typeof storyRegenerateSchema>
export type StoryVersionInput = z.infer<typeof storyVersionSchema>
export type SubmissionReviewInput = z.infer<typeof submissionReviewSchema>
export type RevisionReviewInput = z.infer<typeof revisionReviewSchema>
export type AdStatusUpdateInput = z.infer<typeof adStatusUpdateSchema>
