import { z } from "zod"
import { STORAGE_CONFIG } from "@/constants/storage"
import { canonicalCategorySchema } from "@/lib/validation/category"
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

export const platformEnumSchema = z.enum([
  "Web",
  "iOS",
  "Android",
  "macOS",
  "Windows",
  "Linux",
  "CLI",
  "API",
  "Extension",
  "Plugin",
  "Cloud",
  "Self-Hosted",
])

export const submitProductSchema = z.object({
  submitterId: z.string().min(1, "User ID required"),
  paymentId: z.string().uuid().optional(),
  // The client sets this when a checkout follows; the payment webhook then sends the confirmation.
  checkoutPending: z.boolean().optional(),

  // General
  name: z.string().min(2, "Name must be at least 2 characters").max(100),
  tagline: z
    .string()
    .min(10, "Tagline too short")
    .max(60, "Tagline max 60 characters"),
  description: z.string().min(20, "Description too short").max(2000),

  // Deep Dive (optional)
  problemStatement: z.string().max(1000).optional().or(z.literal("")),
  solution: z.string().max(1000).optional().or(z.literal("")),
  uniqueValue: z.string().max(1000).optional().or(z.literal("")),

  // Links & Media
  websiteUrl: httpUrlRequired("Website URL must be a valid HTTP/HTTPS URL"),
  logoUrl: urlSchema.optional(),
  githubUrl: urlSchema.optional(),
  twitterUrl: urlSchema.optional(),
  linkedinUrl: urlSchema.optional(),
  discordUrl: urlSchema.optional(),
  appStoreUrl: urlSchema.optional(),
  playStoreUrl: urlSchema.optional(),
  chromeExtensionUrl: urlSchema.optional(),
  images: z
    .array(httpUrlRequired("Must be a valid HTTP/HTTPS URL"))
    .max(
      STORAGE_CONFIG.SCREENSHOTS.MAX_COUNT,
      `Maximum ${STORAGE_CONFIG.SCREENSHOTS.MAX_COUNT} screenshots allowed`
    )
    .default([]),
  demoVideoUrl: urlSchema.optional(),
  useCases: z.string().max(2000).optional().or(z.literal("")),

  // Discoverability / SEO/AEO/GEO/ASO
  keywords: z.string().max(500).optional().or(z.literal("")),
  targetAudience: z.string().max(200).optional().or(z.literal("")),
  metaTitle: z.string().max(60).optional().or(z.literal("")),
  metaDescription: z.string().max(160).optional().or(z.literal("")),
  aiContext: z.string().max(1000).optional().or(z.literal("")),
  geoTarget: z.string().max(200).optional().or(z.literal("")),
  asoCategory: z.string().max(100).optional().or(z.literal("")),
  launchYear: z.coerce.number().int().min(2026).optional(),
  launchWeek: z.coerce.number().int().min(1).max(53).optional(),

  // Internal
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
  builtWithTools: z
    .array(
      z.union([
        z.string().min(1).max(100),
        z.object({
          name: z.string().min(1).max(100),
          toolSlug: z.string().optional(),
          toolId: z.string().uuid().optional(),
        }),
      ])
    )
    .optional(),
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

export type SubmitProductInput = z.input<typeof submitProductSchema>
export type SubmitProductData = z.output<typeof submitProductSchema>

export const submitProductLaunchSchema = submitProductSchema.extend({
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
const { images, tags, platforms, pricing } = submitProductSchema.shape

export const updateProductSchema = submitProductSchema
  .omit({
    submitterId: true,
    paymentId: true,
    checkoutPending: true,
    launchYear: true,
    launchWeek: true,
  })
  .extend({
    images: images.unwrap(),
    tags: tags.unwrap(),
    platforms: platforms.unwrap(),
    pricing: pricing.unwrap(),
  })
  .partial()

export type UpdateProductInput = z.input<typeof updateProductSchema>
