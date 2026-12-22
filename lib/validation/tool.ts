import { z } from "zod"
import { platformEnumSchema } from "@/lib/validation/product"
import { canonicalCategorySchema } from "@/lib/validation/category"
import { STORAGE_CONFIG } from "@/constants/storage"
import { safeHttpHref } from "@/utils/urls"

const httpUrlRequired = (message: string) =>
  z
    .string()
    .trim()
    .max(2048, "URL is too long")
    .refine((val) => safeHttpHref(val) !== null && /^https?:\/\//i.test(val), {
      message,
    })

const urlSchema = z
  .string()
  .trim()
  .max(2048, "URL is too long")
  .refine((val) => safeHttpHref(val) !== null && /^https?:\/\//i.test(val), {
    message: "Must be a valid HTTP/HTTPS URL",
  })
  .or(z.literal(""))

export const submitToolSchema = z.object({
  paymentId: z.string().uuid().optional(),
  // The client sets this when a checkout follows; the payment webhook then sends the confirmation.
  checkoutPending: z.boolean().optional(),
  name: z.string().min(2, "Name must be at least 2 characters").max(100),
  tagline: z.string().min(10, "Tagline too short").max(200),
  description: z.string().min(20, "Description too short").max(3000),
  problemStatement: z.string().max(1000).optional().or(z.literal("")),
  solution: z.string().max(1000).optional().or(z.literal("")),
  uniqueValue: z.string().max(1000).optional().or(z.literal("")),
  websiteUrl: httpUrlRequired("Website URL must be a valid HTTP/HTTPS URL"),
  logoUrl: urlSchema.optional(),
  githubUrl: urlSchema.optional(),
  twitterUrl: urlSchema.optional(),
  linkedinUrl: urlSchema.optional(),
  discordUrl: urlSchema.optional(),
  appStoreUrl: urlSchema.optional(),
  playStoreUrl: urlSchema.optional(),
  chromeExtensionUrl: urlSchema.optional(),
  category: canonicalCategorySchema,
  tags: z
    .string()
    .transform((val) =>
      val
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
    )
    .or(z.array(z.string()))
    .default([]),
  platforms: z.array(platformEnumSchema).default([]),
  pricing: z.enum(["Free", "Freemium", "Paid", "Open Source"]).default("Free"),
  images: z
    .array(httpUrlRequired("Must be a valid HTTP/HTTPS URL"))
    .max(
      STORAGE_CONFIG.SCREENSHOTS.MAX_COUNT,
      `Maximum ${STORAGE_CONFIG.SCREENSHOTS.MAX_COUNT} screenshots allowed`
    )
    .default([]),
  demoVideoUrl: urlSchema.optional(),
  useCases: z.string().max(2000).optional().or(z.literal("")),
  keywords: z.string().max(500).optional().or(z.literal("")),
  targetAudience: z.string().max(200).optional().or(z.literal("")),
  geoTarget: z.string().max(100).optional().or(z.literal("")),
  asoCategory: z.string().max(100).optional().or(z.literal("")),
  metaTitle: z.string().max(60).optional().or(z.literal("")),
  metaDescription: z.string().max(160).optional().or(z.literal("")),
  aiContext: z.string().max(1000).optional().or(z.literal("")),
  launchYear: z.coerce.number().int().min(2026).optional(),
  launchWeek: z.coerce.number().int().min(1).max(53).optional(),
  faqs: z
    .array(
      z.object({
        id: z.string().optional(),
        question: z.string().trim().min(1, "Question is required"),
        answer: z.string().trim().min(1, "Answer is required"),
      })
    )
    .optional()
    .nullable()
    .transform((val) => val ?? []),
})

export type SubmitToolInput = z.infer<typeof submitToolSchema>

export const submitToolLaunchSchema = submitToolSchema.extend({
  launchYear: z.coerce
    .number()
    .int()
    .min(2026, "Please select a valid launch week"),
  launchWeek: z.coerce
    .number()
    .int()
    .min(1, "Please select a launch week")
    .max(53, "Please select a valid launch week"),
})

// `.partial()` still fills in a default for a field that wasn't sent, which would overwrite the saved
// value. An update must leave those fields alone, so its schema has no defaults.
const { images, tags, platforms, pricing } = submitToolSchema.shape

export const updateToolSchema = submitToolSchema
  .omit({ paymentId: true, checkoutPending: true, launchYear: true, launchWeek: true })
  .extend({
    images: images.unwrap(),
    tags: tags.unwrap(),
    platforms: platforms.unwrap(),
    pricing: pricing.unwrap(),
  })
  .partial()

export type UpdateToolInput = z.infer<typeof updateToolSchema>
