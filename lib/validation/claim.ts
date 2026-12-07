import { z } from "zod"
import {
  CLAIM_REASON,
  CLAIM_RESOLUTION_ACTION,
  CLAIM_TRANSFER_TARGET,
} from "@/constants/claims"

const httpUrlSchema = z
  .string()
  .trim()
  .max(2048, "URL is too long")
  .refine((val) => {
    try {
      const parsed = new URL(val)
      return parsed.protocol === "http:" || parsed.protocol === "https:"
    } catch {
      return false
    }
  }, "Valid HTTP/HTTPS website URL is required")

export const submitListingClaimSchema = z.object({
  itemType: z.enum(["product", "tool"]),
  itemId: z.string().uuid("Invalid listing ID"),
  websiteUrl: httpUrlSchema,
  reporterEmail: z.string().trim().email("Please enter a valid email address"),
  reason: z.enum([
    CLAIM_REASON.OWNERSHIP_CLAIM,
    CLAIM_REASON.UNAUTHORIZED_LISTING,
    CLAIM_REASON.DUPLICATE,
  ]),
  proofDetails: z
    .string()
    .trim()
    .min(15, "Please provide at least 15 characters explaining the issue or proof of ownership.")
    .max(2000, "Details cannot exceed 2000 characters."),
  turnstileToken: z.string().optional(),
})

export type SubmitListingClaimInput = z.infer<typeof submitListingClaimSchema>

export const resolveListingClaimSchema = z.object({
  action: z.enum([
    CLAIM_RESOLUTION_ACTION.TRANSFER_OWNERSHIP,
    CLAIM_RESOLUTION_ACTION.REMOVE_LISTING,
    CLAIM_RESOLUTION_ACTION.DISMISS,
  ]),
  adminNote: z.string().trim().max(1000).optional(),
  transferTarget: z
    .enum([CLAIM_TRANSFER_TARGET.ACCOUNT, CLAIM_TRANSFER_TARGET.CONTACT_EMAIL])
    .optional(),
})

export type ResolveListingClaimInput = z.infer<typeof resolveListingClaimSchema>
