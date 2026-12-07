import {
  SUBMIT_DRAFT_STORAGE_KEY,
  SUBMIT_DRAFT_TTL_MS,
} from "@/constants/submit"
import type { Tier } from "@/constants/plans"
import type { BuiltWithToolItem } from "@/components/shared/built-with-tools-input"
import type { FaqBuilderItem } from "@/components/shared/faq-builder"

export interface SubmitFormDraftState {
  name: string
  tagline: string
  description: string
  problemStatement: string
  solution: string
  uniqueValue: string
  websiteUrl: string
  logoUrl: string
  githubUrl: string
  twitterUrl: string
  linkedinUrl: string
  discordUrl: string
  appStoreUrl: string
  playStoreUrl: string
  chromeExtensionUrl: string
  images: string[]
  demoVideoUrl: string
  useCases: string
  tools: string
  builtWithTools: BuiltWithToolItem[]
  keywords: string
  targetAudience: string
  metaTitle: string
  metaDescription: string
  aiContext: string
  geoTarget: string
  asoCategory: string
  category: string
  tags: string
  pricing: "Free" | "Freemium" | "Paid" | "Open Source"
  platforms: string[]
  faqs: FaqBuilderItem[]
  launchYear?: number
  launchWeek?: number
}

export interface SubmitDraftPayload {
  activeType: "product" | "tool"
  form: SubmitFormDraftState
  pickedTier: Tier | null
  autofillUrl: string
  pendingScheduleResume: boolean
  savedAt: number
}

export const saveSubmitDraft = (
  payload: Omit<SubmitDraftPayload, "savedAt">
): void => {
  if (typeof window === "undefined") return
  try {
    const cleanForm: SubmitFormDraftState = {
      ...payload.form,
      logoUrl: payload.form.logoUrl.startsWith("blob:")
        ? ""
        : payload.form.logoUrl,
      images: payload.form.images.filter((url) => !url.startsWith("blob:")),
    }

    const record: SubmitDraftPayload = {
      ...payload,
      form: cleanForm,
      savedAt: Date.now(),
    }
    window.localStorage.setItem(
      SUBMIT_DRAFT_STORAGE_KEY,
      JSON.stringify(record)
    )
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export const loadSubmitDraft = (): SubmitDraftPayload | null => {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(SUBMIT_DRAFT_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as SubmitDraftPayload
    if (!parsed || typeof parsed.savedAt !== "number") {
      clearSubmitDraft()
      return null
    }
    if (Date.now() - parsed.savedAt > SUBMIT_DRAFT_TTL_MS) {
      clearSubmitDraft()
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export const clearSubmitDraft = (): void => {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(SUBMIT_DRAFT_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}
