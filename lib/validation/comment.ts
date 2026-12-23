import { z } from "zod"
import { containsLink } from "@/utils/comments/contains-link"

export const createCommentSchema = z.object({
  userId: z.string().optional(),
  body: z
    .string()
    .min(1, "Comment cannot be empty")
    .max(1000, "Comment too long (max 1000 characters)")
    .refine((val) => !containsLink(val), {
      message: "Links are not allowed in comments",
    })
    .transform((val) => val.replace(/<[^>]*>/g, "").trim()),
})

export const deleteCommentSchema = z.object({
  userId: z.string().min(1, "User ID required"),
})

export type CreateCommentInput = z.input<typeof createCommentSchema>
export type CreateCommentData = z.output<typeof createCommentSchema>
