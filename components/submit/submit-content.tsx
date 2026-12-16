"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import Image from "next/image"
import { PageHeader } from "@/components/shared/page-header"
import { AI_PROMPTS } from "@/lib/prompts"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import {
  Globe,
  AlertCircle,
  Video,
  Plus,
  Sparkles,
  Package,
  Wrench,
} from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useRouter, useSearchParams } from "next/navigation"
import { useUserListingCredit } from "@/hooks/users/use-user-listing-credit"
import { useLaunchAvailability } from "@/hooks/launches/use-launch-availability"
import {
  getLaunchPaymentPath,
  getSubmitEntryUrl,
  getSubmitTier,
  isSelectedFreeWeekFull,
} from "@/utils/submit/checkout-flow"
import { useCheckout } from "@/hooks/payments/use-checkout"
import { TierSelector } from "./tier-selector"
import { LockedSectionBanner } from "./locked-section-banner"
import { PLANS, PRICING, TIER, isPaidTier, type Tier } from "@/constants/plans"
import { ROUTES } from "@/constants/routes"
import { FREE_IMAGE_LIMIT, PREMIUM_IMAGE_LIMIT } from "@/constants/submit"
import { LISTING_URL_CONFLICT_CODE } from "@/constants/claims"
import { PLATFORMS } from "@/constants/platforms"
import { OFFICIAL_CATEGORIES } from "@/constants/categories"
import { useSubmitTool } from "@/hooks/tools/use-submit-tool"
import { useSubmitProduct } from "@/hooks/products/use-submit-product"
import { useAiAutofill } from "@/hooks/submit/use-ai-autofill"
import { useCheckListingUrl } from "@/hooks/submit/use-check-listing-url"
import { checkListingUrl } from "@/lib/api/listings"
import { ApiError } from "@/lib/api/axios-instance"
import { uploadFileToStorage } from "@/lib/api/upload"
import type { ActiveListingMatch } from "@/db/queries/listings/check-url"
import { submitToolSchema } from "@/lib/validation/tool"
import { submitProductSchema } from "@/lib/validation/product"
import { useSession } from "@/lib/auth/client"
import { useAuthModal } from "@/hooks/auth/use-auth-modal"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  submitSectionHeaderRequired,
  submitSectionHeaderOptional,
  submitSectionHeaderDiscoverability,
  submitAiAutofillContainer,
  submitAuthStatusBar,
  submitUrlConflictBanner,
  primaryActionButton,
} from "@/utils/styles"
import { cn } from "@/lib/utils"
import {
  BuiltWithToolsInput,
  type BuiltWithToolItem,
} from "@/components/shared/built-with-tools-input"
import { FaqBuilder } from "@/components/shared/faq-builder"
import { toast } from "@/components/ui/toast"
import { getCheckoutReturnStatus } from "@/utils/checkout-status"
import { getFaviconUrl } from "@/utils/urls"
import { LaunchWeekPicker } from "@/components/shared/launch-week-picker"
import {
  ScheduleLaunchDialog,
  type LaunchChoice,
} from "./schedule-launch-dialog"
import { LaunchResultDialog } from "./launch-result-dialog"
import { ListingClaimDialog } from "./listing-claim-dialog"
import { TurnstileWidget } from "./turnstile-widget"
import {
  savePendingLaunch,
  type PendingLaunch,
} from "@/utils/submit/pending-launch"
import {
  clearSubmitDraft,
  loadSubmitDraft,
  saveSubmitDraft,
  type SubmitFormDraftState,
} from "@/utils/submit/draft"
import {
  clearAllPendingMedia,
  getAllPendingMedia,
  removePendingMediaFile,
  savePendingMediaFile,
  syncPendingScreenshotsToDb,
} from "@/utils/submit/pending-media"
import { EmbedBadgeDialog } from "@/components/shared/embed-badge-dialog"
import { LogoUploader } from "@/components/shared/logo-uploader"
import { ScreenshotsUploader } from "@/components/shared/screenshots-uploader"
import type { DbProduct, DbTool } from "@/types/entities"
import { trackLaunchFunnel, trackSubmitProduct } from "@/lib/analytics/events"

const emptyForm: SubmitFormDraftState = {
  name: "",
  tagline: "",
  description: "",
  problemStatement: "",
  solution: "",
  uniqueValue: "",
  websiteUrl: "",
  logoUrl: "",
  githubUrl: "",
  twitterUrl: "",
  linkedinUrl: "",
  discordUrl: "",
  appStoreUrl: "",
  playStoreUrl: "",
  chromeExtensionUrl: "",
  images: [],
  demoVideoUrl: "",
  useCases: "",
  tools: "",
  builtWithTools: [],
  keywords: "",
  targetAudience: "",
  metaTitle: "",
  metaDescription: "",
  aiContext: "",
  geoTarget: "",
  asoCategory: "",
  category: "",
  tags: "",
  pricing: "Free",
  platforms: [],
  faqs: [],
  launchYear: undefined,
  launchWeek: undefined,
}

const isValidHttpsUrl = (rawUrl: string): boolean => {
  const trimmed = rawUrl.trim()
  if (!trimmed.startsWith("https://")) return false
  try {
    const url = new URL(trimmed)
    if (url.protocol !== "https:") return false
    const hostname = url.hostname
    if (!hostname || !hostname.includes(".")) return false
    const parts = hostname.split(".").filter(Boolean)
    if (parts.length < 2) return false
    const tld = parts[parts.length - 1]
    return tld.length >= 2 && !hostname.includes(" ")
  } catch {
    return false
  }
}

interface SubmitContentProps {
  initialType?: "product" | "tool"
  initialTool?: BuiltWithToolItem | null
  initialUrl?: string
}

const CornerBorders = ({ active }: { active: boolean }) => (
  <div
    className={cn(
      "pointer-events-none absolute -inset-1 z-0 transition-opacity",
      active ? "opacity-100" : "opacity-0 group-hover/tab:opacity-100"
    )}
  >
    <div
      className={cn(
        "absolute top-0 left-0 size-2 border-t-2 border-l-2 transition-colors",
        active ? "border-slate-800" : "border-slate-400"
      )}
    />
    <div
      className={cn(
        "absolute top-0 right-0 size-2 border-t-2 border-r-2 transition-colors",
        active ? "border-slate-800" : "border-slate-400"
      )}
    />
    <div
      className={cn(
        "absolute bottom-0 left-0 size-2 border-b-2 border-l-2 transition-colors",
        active ? "border-slate-800" : "border-slate-400"
      )}
    />
    <div
      className={cn(
        "absolute right-0 bottom-0 size-2 border-r-2 border-b-2 transition-colors",
        active ? "border-slate-800" : "border-slate-400"
      )}
    />
  </div>
)

export const SubmitContent = ({
  initialType = "product",
  initialTool = null,
  initialUrl = "",
}: SubmitContentProps) => {
  const [activeType, setActiveType] = useState<"product" | "tool">(initialType)
  const [form, setForm] = useState<SubmitFormDraftState>(() => ({
    ...emptyForm,
    websiteUrl: initialUrl || "",
    builtWithTools: initialTool ? [initialTool] : [],
  }))
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState(false)
  const [pendingChoice, setPendingChoice] = useState<LaunchChoice | null>(null)
  const [pickedTier, setPickedTier] = useState<Tier | null>(null)
  const [isBadgeDialogOpen, setIsBadgeDialogOpen] = useState(false)
  const [scheduledEntity, setScheduledEntity] = useState<Pick<
    PendingLaunch,
    "name" | "slug" | "type" | "websiteUrl"
  > | null>(null)
  const [autofillUrl, setAutofillUrl] = useState(initialUrl || "")
  const [undoSnapshot, setUndoSnapshot] = useState<SubmitFormDraftState | null>(
    null
  )
  const [pendingLogoFile, setPendingLogoFile] = useState<File | null>(null)
  const [pendingScreenshotFiles, setPendingScreenshotFiles] = useState<File[]>([])
  const [hasHydratedDraft, setHasHydratedDraft] = useState(false)
  const [pendingScheduleResume, setPendingScheduleResume] = useState(false)
  const [isUploadingStagedMedia, setIsUploadingStagedMedia] = useState(false)
  const [isCheckingUrlOnSubmit, setIsCheckingUrlOnSubmit] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState("")
  const [turnstileNonce, setTurnstileNonce] = useState(0)
  const [debouncedWebsiteUrl, setDebouncedWebsiteUrl] = useState(initialUrl || "")
  const [debouncedAutofillUrl, setDebouncedAutofillUrl] = useState(initialUrl || "")
  const [claimDialogListing, setClaimDialogListing] =
    useState<ActiveListingMatch | null>(null)
  const [isClaimDialogOpen, setIsClaimDialogOpen] = useState(false)

  const resumeHandledRef = useRef(false)
  const autoFlushAttemptedRef = useRef(false)

  const searchParams = useSearchParams()
  const { data: session, isPending: isSessionPending } = useSession()
  const { openAuthModal } = useAuthModal()
  const user = session?.user
  const currentUserId = user?.id

  const router = useRouter()
  const { data: userCredit, refetch: refreshCredit, isFetching: isCheckingCredit } =
    useUserListingCredit(Boolean(currentUserId))
  const [returningForCredit, setReturningForCredit] = useState(() => {
    const status = getCheckoutReturnStatus(searchParams)
    return (
      searchParams.get("unlocked") === "true" &&
      Boolean(searchParams.get("payment_id")) &&
      status !== "failed" &&
      status !== "cancelled"
    )
  })
  const creditTier = userCredit?.id ? userCredit.tier : undefined
  const creditPending = returningForCredit && !creditTier
  const urlTier = searchParams.get("tier")

  // Untouched, the tier follows a prepaid credit, then a ?tier= link, then Free.
  const selectedTier = getSubmitTier(pickedTier, creditTier, urlTier)
  const { data: availability } = useLaunchAvailability()
  const freeWeekFull = isSelectedFreeWeekFull(
    availability?.weeks,
    form.launchYear,
    form.launchWeek
  )
  const hasActiveAccess = isPaidTier(selectedTier) || Boolean(creditTier)

  const checkoutMutation = useCheckout()

  const handleSelectTier = (tier: Tier) => {
    setPickedTier(tier)
    if (urlTier) {
      const url = new URL(window.location.href)
      url.searchParams.delete("tier")
      window.history.replaceState(null, "", url.toString())
    }
    trackLaunchFunnel("tier_selected", { itemType: activeType, tier })
  }
  const {
    mutateAsync: submitToolMutation,
    isPending: isToolSubmitting,
    error: toolError,
  } = useSubmitTool()
  const {
    mutateAsync: submitProductMutation,
    isPending: isProductSubmitting,
    error: productError,
  } = useSubmitProduct()
  const { mutateAsync: runAiAutofill, isPending: isAutofilling } =
    useAiAutofill()

  const currentAutofillCandidate = autofillUrl.trim() || form.websiteUrl.trim()
  const isAutofillUrlValid = isValidHttpsUrl(currentAutofillCandidate)

  const isSubmitting =
    isToolSubmitting ||
    isProductSubmitting ||
    pendingChoice !== null ||
    isUploadingStagedMedia ||
    isCheckingUrlOnSubmit
  const submissionError = activeType === "product" ? productError : toolError

  // Debounce URL inputs for live duplicate detection
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedWebsiteUrl(form.websiteUrl.trim())
    }, 500)
    return () => clearTimeout(timer)
  }, [form.websiteUrl])

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedAutofillUrl(autofillUrl.trim())
    }, 500)
    return () => clearTimeout(timer)
  }, [autofillUrl])

  const sessionKey = currentUserId ?? "anon"
  const { data: websiteUrlCheck } = useCheckListingUrl(
    debouncedWebsiteUrl,
    isValidHttpsUrl(debouncedWebsiteUrl),
    sessionKey
  )
  const { data: autofillUrlCheck } = useCheckListingUrl(
    debouncedAutofillUrl,
    isValidHttpsUrl(debouncedAutofillUrl) &&
      debouncedAutofillUrl !== debouncedWebsiteUrl,
    sessionKey
  )

  const websiteUrlConflict = websiteUrlCheck?.exists
    ? websiteUrlCheck.listing
    : null
  const autofillUrlConflict = autofillUrlCheck?.exists
    ? autofillUrlCheck.listing
    : websiteUrlConflict && autofillUrl.trim() === form.websiteUrl.trim()
      ? websiteUrlConflict
      : null

  // Hydrate draft and IndexedDB media on mount
  useEffect(() => {
    let mounted = true
    const hydrate = async () => {
      const draft = loadSubmitDraft()
      const resumeParam = searchParams.get("resume") === "schedule"
      const hasExplicitNewUrl =
        Boolean(initialUrl) &&
        draft?.form.websiteUrl !== initialUrl &&
        !draft?.pendingScheduleResume &&
        !resumeParam

      if (draft && !hasExplicitNewUrl) {
        setActiveType(draft.activeType)
        setForm({
          ...emptyForm,
          ...draft.form,
          builtWithTools:
            draft.form.builtWithTools?.length > 0
              ? draft.form.builtWithTools
              : initialTool && !draft.pendingScheduleResume && !resumeParam
                ? [initialTool]
                : [],
        })
        setPickedTier(isPaidTier(urlTier) ? urlTier : draft.pickedTier)
        setAutofillUrl(draft.autofillUrl)
        if (draft.pendingScheduleResume || resumeParam) {
          setPendingScheduleResume(true)
        }
      } else {
        if (isPaidTier(urlTier)) setPickedTier(urlTier)
        if (hasExplicitNewUrl) {
          await clearAllPendingMedia()
        }
        if (resumeParam) {
          setPendingScheduleResume(true)
        }
      }

      if (!hasExplicitNewUrl) {
        const media = await getAllPendingMedia()
        if (!mounted) return
        if (media.logo) setPendingLogoFile(media.logo)
        if (media.screenshots.length > 0) {
          setPendingScreenshotFiles(media.screenshots)
        }
      }
      if (!mounted) return
      setHasHydratedDraft(true)
    }

    hydrate()
    return () => {
      mounted = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep draft synced to localStorage after initial hydration
  useEffect(() => {
    if (!hasHydratedDraft) return
    const timer = setTimeout(() => {
      saveSubmitDraft({
        activeType,
        form,
        pickedTier,
        autofillUrl,
        pendingScheduleResume,
      })
    }, 300)
    return () => clearTimeout(timer)
  }, [
    hasHydratedDraft,
    activeType,
    form,
    pickedTier,
    autofillUrl,
    pendingScheduleResume,
  ])

  const openConflictDialog = useCallback((listing: ActiveListingMatch) => {
    setClaimDialogListing(listing)
    setIsClaimDialogOpen(true)
  }, [])

  const flushPendingMedia = useCallback(async (): Promise<{
    logoUrl: string
    images: string[]
  }> => {
    let nextLogoUrl = form.logoUrl
    let nextImages = [...form.images]

    if (!pendingLogoFile && pendingScreenshotFiles.length === 0) {
      return { logoUrl: nextLogoUrl, images: nextImages }
    }

    setIsUploadingStagedMedia(true)
    try {
      if (pendingLogoFile) {
        nextLogoUrl = await uploadFileToStorage("logo", pendingLogoFile)
        setPendingLogoFile(null)
        await removePendingMediaFile("logo")
        setForm((prev) => ({
          ...prev,
          logoUrl: nextLogoUrl,
        }))
      }

      if (pendingScreenshotFiles.length > 0) {
        const results = await Promise.allSettled(
          pendingScreenshotFiles.map((file) =>
            uploadFileToStorage("screenshot", file)
          )
        )
        const succeededUrls: string[] = []
        const failedFiles: File[] = []

        results.forEach((result, index) => {
          if (result.status === "fulfilled") {
            succeededUrls.push(result.value)
          } else {
            failedFiles.push(pendingScreenshotFiles[index])
          }
        })

        if (succeededUrls.length > 0) {
          nextImages = [...nextImages, ...succeededUrls].slice(
            0,
            PREMIUM_IMAGE_LIMIT
          )
          setForm((prev) => ({
            ...prev,
            images: nextImages,
          }))
        }

        setPendingScreenshotFiles(failedFiles)
        await syncPendingScreenshotsToDb(failedFiles)

        if (failedFiles.length > 0) {
          throw new Error(
            `${failedFiles.length} staged screenshot(s) failed to upload. Please retry.`
          )
        }
      }

      return { logoUrl: nextLogoUrl, images: nextImages }
    } finally {
      setIsUploadingStagedMedia(false)
    }
  }, [form.logoUrl, form.images, pendingLogoFile, pendingScreenshotFiles])

  // Auto-flush staged local media once authenticated even if user signed in via "Sign in" bar
  useEffect(() => {
    if (
      !hasHydratedDraft ||
      isSessionPending ||
      !currentUserId ||
      pendingScheduleResume ||
      isUploadingStagedMedia ||
      autoFlushAttemptedRef.current ||
      (!pendingLogoFile && pendingScreenshotFiles.length === 0)
    ) {
      return
    }
    autoFlushAttemptedRef.current = true
    const runAutoFlush = async () => {
      await Promise.resolve()
      try {
        await flushPendingMedia()
      } catch (err) {
        toast.error(
          "Media upload failed",
          err instanceof Error
            ? err.message
            : "Could not upload staged images. Please retry."
        )
      }
    }
    void runAutoFlush()
  }, [
    hasHydratedDraft,
    isSessionPending,
    currentUserId,
    pendingScheduleResume,
    isUploadingStagedMedia,
    pendingLogoFile,
    pendingScreenshotFiles.length,
    flushPendingMedia,
  ])

  // Auto-resume schedule flow after OAuth sign-in return
  useEffect(() => {
    if (
      !hasHydratedDraft ||
      isSessionPending ||
      !currentUserId ||
      !pendingScheduleResume ||
      resumeHandledRef.current
    ) {
      return
    }
    resumeHandledRef.current = true

    const resumeFlow = async () => {
      try {
        await flushPendingMedia()
      } catch (err) {
        setPendingScheduleResume(false)
        toast.error(
          "Media upload failed",
          err instanceof Error
            ? err.message
            : "Could not upload staged images. Please retry."
        )
        return
      }

      setPendingScheduleResume(false)
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href)
        url.searchParams.delete("resume")
        window.history.replaceState(null, "", url.toString())
      }

      if (isValidHttpsUrl(form.websiteUrl)) {
        try {
          const urlCheck = await checkListingUrl(form.websiteUrl.trim())
          if (urlCheck.exists && urlCheck.listing) {
            openConflictDialog(urlCheck.listing)
            return
          }
        } catch {
          // Proceed to dialog; server POST also enforces uniqueness
        }
      }

      setIsScheduleDialogOpen(true)
      trackLaunchFunnel("schedule_dialog_open", {
        itemType: activeType,
        tier: selectedTier,
      })
    }

    resumeFlow()
  }, [
    hasHydratedDraft,
    isSessionPending,
    currentUserId,
    pendingScheduleResume,
    flushPendingMedia,
    form.websiteUrl,
    activeType,
    selectedTier,
    openConflictDialog,
  ])

  const handlePendingLogoChange = async (file: File | null) => {
    setPendingLogoFile(file)
    if (file) {
      await savePendingMediaFile("logo", file)
    } else {
      await removePendingMediaFile("logo")
    }
  }

  const handlePendingScreenshotsChange = async (files: File[]) => {
    setPendingScreenshotFiles(files)
    await syncPendingScreenshotsToDb(files)
  }

  const openSignInForSubmit = (resumeSchedule: boolean) => {
    saveSubmitDraft({
      activeType,
      form,
      pickedTier: pickedTier ?? (isPaidTier(urlTier) ? urlTier : null),
      autofillUrl,
      pendingScheduleResume: resumeSchedule,
    })
    const redirectTarget = getSubmitEntryUrl({
      type: activeType,
      tier: isPaidTier(selectedTier) ? selectedTier : null,
      resumeSchedule,
    })
    openAuthModal({
      redirectTo: redirectTarget,
      title:
        activeType === "product"
          ? "Sign in with Google to schedule your product launch"
          : "Sign in with Google to schedule your developer tool",
      description:
        "Your form progress and selected images are saved and will resume automatically after sign-in.",
    })
  }

  const handleTypeChange = (newType: "product" | "tool") => {
    if (newType === activeType) return
    setActiveType(newType)
    setErrors({})

    if (newType === "tool") {
      setForm((prev) => ({
        ...prev,
        builtWithTools: [],
        tools: "",
      }))
    }

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href)
      url.searchParams.set("type", newType)
      window.history.replaceState(null, "", url.toString())
    }
  }

  const set =
    (key: keyof typeof emptyForm) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((prev) => ({ ...prev, [key]: e.target.value }))
      setErrors((prev) => ({ ...prev, [key]: [] }))
    }

  const handleWebsiteUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setForm((prev) => ({
      ...prev,
      websiteUrl: val,
    }))
    setErrors((prev) => ({ ...prev, websiteUrl: [] }))
  }

  const handleAiAutofill = async () => {
    const targetUrl = autofillUrl.trim() || form.websiteUrl.trim()
    if (!isValidHttpsUrl(targetUrl)) {
      toast.error(
        "Invalid HTTPS URL",
        "Please provide a complete and secure HTTPS website URL (e.g. https://yourproduct.com)."
      )
      return
    }

    if (
      autofillUrlConflict &&
      (debouncedAutofillUrl === targetUrl ||
        (!autofillUrl.trim() && debouncedWebsiteUrl === targetUrl))
    ) {
      openConflictDialog(autofillUrlConflict)
      return
    }

    if (
      !currentUserId &&
      Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()) &&
      !turnstileToken
    ) {
      toast.error(
        "Verification pending",
        "Please complete the human verification check below and try again."
      )
      return
    }

    try {
      const res = await runAiAutofill({
        url: targetUrl,
        turnstileToken: !currentUserId ? turnstileToken : undefined,
      })
      const data = res.data

      setUndoSnapshot({ ...form })
      setForm((prev) => ({
        ...prev,
        websiteUrl: prev.websiteUrl.trim() ? prev.websiteUrl : targetUrl,
        name: data.name || prev.name,
        tagline: data.tagline || prev.tagline,
        description: data.description || prev.description,
        problemStatement: data.problemStatement || prev.problemStatement,
        solution: data.solution || prev.solution,
        uniqueValue: data.uniqueValue || prev.uniqueValue,
        useCases: data.useCases || prev.useCases,
        platforms:
          data.platforms && data.platforms.length > 0
            ? data.platforms
            : prev.platforms,
        tags:
          data.tags && data.tags.length > 0 ? data.tags.join(", ") : prev.tags,
        category: data.category || prev.category,
        builtWithTools:
          activeType === "product" &&
          data.builtWithTools &&
          data.builtWithTools.length > 0
            ? data.builtWithTools
            : prev.builtWithTools,
        githubUrl: data.githubUrl || prev.githubUrl,
        twitterUrl: data.twitterUrl || prev.twitterUrl,
        linkedinUrl: data.linkedinUrl || prev.linkedinUrl,
        discordUrl: data.discordUrl || prev.discordUrl,
        appStoreUrl: data.appStoreUrl || prev.appStoreUrl,
        playStoreUrl: data.playStoreUrl || prev.playStoreUrl,
        chromeExtensionUrl: data.chromeExtensionUrl || prev.chromeExtensionUrl,
        logoUrl: prev.logoUrl,
      }))

      if (!autofillUrl) {
        setAutofillUrl(targetUrl)
      }

      toast.success(
        res.cached ? "Autofilled from Cache!" : "Autofilled with AI!",
        "Review the generated details before submitting."
      )
    } catch (err: unknown) {
      if (
        err instanceof ApiError &&
        err.code === LISTING_URL_CONFLICT_CODE &&
        err.data?.existingListing
      ) {
        openConflictDialog(err.data.existingListing as ActiveListingMatch)
        return
      }
      toast.error(
        "Autofill Failed",
        err instanceof Error
          ? err.message
          : "Unable to analyze the website URL."
      )
    } finally {
      if (!currentUserId) {
        setTurnstileNonce((n) => n + 1)
      }
    }
  }

  const handleUndoAutofill = () => {
    if (undoSnapshot) {
      setForm(undoSnapshot)
      setUndoSnapshot(null)
      toast.info(
        "Autofill Reverted",
        "Your previous form inputs have been restored."
      )
    }
  }

  const togglePlatform = (platform: string) => {
    setForm((prev) => ({
      ...prev,
      platforms: prev.platforms.includes(platform)
        ? prev.platforms.filter((p) => p !== platform)
        : [...prev.platforms, platform],
    }))
  }

  const validateForm = (userId: string, includePremium: boolean) => {
    const nonBlankFaqs = form.faqs
      .map((f) => ({
        id: f.id,
        question: f.question.trim(),
        answer: f.answer.trim(),
      }))
      .filter((f) => f.question || f.answer)

    const incompleteFaq = nonBlankFaqs.find((f) => !f.question || !f.answer)
    if (incompleteFaq) {
      toast.error(
        "Incomplete FAQ",
        "Every added FAQ must have both a question and an answer."
      )
      return null
    }

    const faviconUrl = getFaviconUrl(form.websiteUrl)
    const resolvedLogoUrl = form.logoUrl?.trim() || faviconUrl || ""

    const premiumFields = {
      faqs: nonBlankFaqs,
      images: form.images.slice(0, PREMIUM_IMAGE_LIMIT),
      metaTitle: form.metaTitle,
      metaDescription: form.metaDescription,
      aiContext: form.aiContext,
      geoTarget: form.geoTarget,
      asoCategory: form.asoCategory,
      keywords: form.keywords,
    }
    const effectiveFaqs = includePremium ? nonBlankFaqs : []
    const effectiveImages = form.images.slice(
      0,
      includePremium ? PREMIUM_IMAGE_LIMIT : FREE_IMAGE_LIMIT
    )
    const effectiveMetaTitle = includePremium ? form.metaTitle : ""
    const effectiveMetaDescription = includePremium ? form.metaDescription : ""
    const effectiveAiContext = includePremium ? form.aiContext : ""
    const effectiveGeoTarget = includePremium ? form.geoTarget : ""
    const effectiveAsoCategory = includePremium ? form.asoCategory : ""
    const effectiveKeywords = includePremium ? form.keywords : ""

    if (activeType === "product") {
      const payload = {
        ...form,
        logoUrl: resolvedLogoUrl,
        faqs: effectiveFaqs,
        images: effectiveImages,
        metaTitle: effectiveMetaTitle,
        metaDescription: effectiveMetaDescription,
        aiContext: effectiveAiContext,
        geoTarget: effectiveGeoTarget,
        asoCategory: effectiveAsoCategory,
        keywords: effectiveKeywords,
        builtWithTools: form.builtWithTools,
      }

      const parsed = submitProductSchema.safeParse({
        ...payload,
        submitterId: userId,
      })

      if (!parsed.success) {
        setErrors(
          parsed.error.flatten().fieldErrors as Record<string, string[]>
        )
        toast.error(
          "Validation Error",
          "Please review the required fields highlighted in red."
        )
        return null
      }

      return { type: "product" as const, data: parsed.data, premiumFields }
    } else {
      const payload = {
        ...form,
        logoUrl: resolvedLogoUrl,
        faqs: effectiveFaqs,
        images: effectiveImages,
        metaTitle: effectiveMetaTitle,
        metaDescription: effectiveMetaDescription,
        aiContext: effectiveAiContext,
        geoTarget: effectiveGeoTarget,
        asoCategory: effectiveAsoCategory,
        keywords: effectiveKeywords,
      }

      const parsed = submitToolSchema.safeParse(payload)

      if (!parsed.success) {
        setErrors(
          parsed.error.flatten().fieldErrors as Record<string, string[]>
        )
        toast.error(
          "Validation Error",
          "Please review the required fields highlighted in red."
        )
        return null
      }

      return { type: "tool" as const, data: parsed.data, premiumFields }
    }
  }

  const handleSelectWeek = (year: number, week: number) =>
    setForm((prev) => ({ ...prev, launchYear: year, launchWeek: week }))

  const hasPremiumOnlyFields = Boolean(
    form.faqs.some((faq) => faq.question.trim() || faq.answer.trim()) ||
    form.images.length + pendingScreenshotFiles.length > FREE_IMAGE_LIMIT ||
    form.metaTitle ||
    form.metaDescription ||
    form.aiContext ||
    form.geoTarget ||
    form.asoCategory ||
    form.keywords
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateForm(currentUserId ?? "pending-auth", hasActiveAccess)) return

    if (isValidHttpsUrl(form.websiteUrl)) {
      setIsCheckingUrlOnSubmit(true)
      try {
        const urlCheck = await checkListingUrl(form.websiteUrl.trim())
        if (urlCheck.exists && urlCheck.listing) {
          openConflictDialog(urlCheck.listing)
          return
        }
      } catch {
        // Proceed; server POST still enforces uniqueness
      } finally {
        setIsCheckingUrlOnSubmit(false)
      }
    }

    if (!currentUserId) {
      openSignInForSubmit(true)
      return
    }

    try {
      await flushPendingMedia()
    } catch (err) {
      toast.error(
        "Media upload failed",
        err instanceof Error
          ? err.message
          : "Failed to upload selected images. Please try again."
      )
      return
    }

    setIsScheduleDialogOpen(true)
    trackLaunchFunnel("schedule_dialog_open", {
      itemType: activeType,
      tier: selectedTier,
    })
  }

  const submitListing = async (
    valid: NonNullable<ReturnType<typeof validateForm>>,
    paymentId?: string,
    checkoutPending?: boolean
  ): Promise<DbProduct | DbTool> => {
    // The API sets submitterId from the session, so the client value is ignored.
    if (valid.type === "product") {
      return (await submitProductMutation({
        ...valid.data,
        paymentId,
        checkoutPending,
      })) as DbProduct
    }
    return (await submitToolMutation({ ...valid.data, paymentId, checkoutPending })) as DbTool
  }

  const resetAfterLaunch = () => {
    if (returningForCredit) {
      setReturningForCredit(false)
      const url = new URL(window.location.href)
      url.searchParams.delete("unlocked")
      url.searchParams.delete("payment_id")
      url.searchParams.delete("tier")
      window.history.replaceState(null, "", url.toString())
    }
    setIsScheduleDialogOpen(false)
    setPendingChoice(null)
    setPickedTier(null)
    setForm(emptyForm)
    setAutofillUrl("")
    setPendingLogoFile(null)
    setPendingScreenshotFiles([])
    setPendingScheduleResume(false)
    setErrors({})
    clearSubmitDraft()
    clearAllPendingMedia().catch(() => {})
  }

  const handleLaunch = async (choice: LaunchChoice) => {
    if (!user?.id || pendingChoice !== null) return
    if (creditPending) {
      const result = await refreshCredit()
      if (!result.data?.id) {
        toast.error(
          "Credit not confirmed yet",
          "Your draft is saved. Check again before attempting another payment."
        )
      }
      return
    }
    if (choice === "pay" && isPaidTier(selectedTier)) {
      trackLaunchFunnel("launch_paid_attempt", {
        itemType: activeType,
        tier: selectedTier,
      })
    }
    const paymentPath = getLaunchPaymentPath(choice, freeWeekFull)
    if (paymentPath === "blocked") {
      toast.error("Free week is full", "Choose a later week to launch for free.")
      return
    }
    const valid = validateForm(user.id, choice !== "free")
    if (!valid) {
      setIsScheduleDialogOpen(false)
      return
    }

    setPendingChoice(choice)
    if (paymentPath === "prepay-credit" && isPaidTier(selectedTier)) {
      // Buy a verified credit without creating a Free listing or consuming a Free slot.
      saveSubmitDraft({
        activeType,
        form,
        pickedTier: selectedTier,
        autofillUrl,
        pendingScheduleResume: false,
      })
      try {
        await checkoutMutation.mutateAsync({
          paymentType: "listing",
          tier: selectedTier,
          returnToSubmit: true,
        })
      } catch {
        // The checkout hook shows the error; keep the draft for a retry.
        setPendingChoice(null)
      }
      return
    }
    let created: DbProduct | DbTool
    try {
      created = await submitListing(
        valid,
        choice === "credit" ? userCredit?.id : undefined,
        choice === "pay" && isPaidTier(selectedTier)
      )
    } catch (err: unknown) {
      setPendingChoice(null)
      if (
        err instanceof ApiError &&
        err.code === LISTING_URL_CONFLICT_CODE &&
        err.data?.existingListing
      ) {
        setIsScheduleDialogOpen(false)
        openConflictDialog(err.data.existingListing as ActiveListingMatch)
        return
      }
      toast.error(
        "Scheduling Failed",
        err instanceof Error ? err.message : "Failed to schedule launch"
      )
      return
    }

    trackSubmitProduct({
      itemId: created.id,
      itemName: form.name,
      itemSlug: created.slug,
      itemType: valid.type,
      category: form.category,
      pricing: form.pricing,
    })
    const entity = {
      name: form.name,
      slug: created.slug,
      type: valid.type,
      websiteUrl: form.websiteUrl,
    }

    if (choice === "pay" && isPaidTier(selectedTier)) {
      const tier = selectedTier
      savePendingLaunch({
        ...entity,
        id: created.id,
        tier,
        premiumFields: valid.premiumFields,
      })
      trackLaunchFunnel("launch_paid_click", { itemType: valid.type, tier })
      try {
        await checkoutMutation.mutateAsync({
          paymentType: "listing",
          tier,
          itemType: valid.type,
          itemId: created.id,
          returnToSubmit: true,
        })
      } catch {
        // The listing is saved as a Free launch; the result dialog offers to retry payment.
        resetAfterLaunch()
        router.replace(
          ROUTES.SUBMIT_LAUNCH_RESULT(created.id, valid.type, tier) +
            "&status=failed"
        )
      }
      return
    }

    resetAfterLaunch()
    if (created.tier === TIER.FREE) {
      trackLaunchFunnel("launch_free", { itemType: valid.type })
      setScheduledEntity(entity)
      setIsBadgeDialogOpen(true)
      toast.success(
        "Launch Scheduled!",
        entity.name + " is scheduled for launch."
      )
    } else {
      toast.success(
        "Launch Scheduled!",
        entity.name + " is scheduled with " + PLANS[created.tier].name + "."
      )
    }
  }

  const showBadgeFor = (launch: PendingLaunch) => {
    setScheduledEntity(launch)
    setIsBadgeDialogOpen(true)
  }

  const typeLabel = activeType === "product" ? "Product" : "Tool"

  return (
    <div className="relative flex min-h-full flex-col bg-slate-50/50 pb-20">
      <PageHeader
        heading="Launch Your Product or Dev Tool for Free"
        description={`List your ${activeType === "product" ? "product, SaaS, or web app" : "developer tool, library, API, or infrastructure product"} for the developer ecosystem and AI models to discover.`}
        aiPrompt={AI_PROMPTS.submit}
      />

      {/* Auth Status Bar */}
      <div className={submitAuthStatusBar}>
        {user ? (
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <Avatar className="size-6 border border-border">
              {user.image && (
                <AvatarImage src={user.image} alt={user.name || "User"} />
              )}
              <AvatarFallback className="bg-slate-900 text-[10px] text-white">
                {user.name?.slice(0, 2).toUpperCase() || "ME"}
              </AvatarFallback>
            </Avatar>
            <span>
              Submitting as{" "}
              <span className="font-semibold text-slate-900">
                {user.name || user.email}
              </span>
            </span>
          </div>
        ) : (
          <>
            <p className="text-xs text-slate-600">
              Fill out your launch details below — you&apos;ll sign in with
              Google when scheduling.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => openSignInForSubmit(false)}
            >
              Sign in
            </Button>
          </>
        )}
      </div>

      {/* Top Type Selector Tabs - Compact, Full-Width with Corner Outline Style */}
      <div className="w-full border-b border-dashed border-border bg-white px-4 py-3 sm:px-6 md:px-8">
        <div className="grid w-full grid-cols-2 gap-2.5 sm:gap-3">
          <div className="group/tab relative flex-1">
            <button
              type="button"
              onClick={() => handleTypeChange("product")}
              className={cn(
                "relative z-10 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-md border text-xs font-semibold transition-all sm:text-sm",
                activeType === "product"
                  ? "border-slate-300 bg-slate-100/90 font-bold text-slate-950 shadow-2xs"
                  : "border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              )}
            >
              <Package className="size-3.5 shrink-0 text-indigo-600 sm:size-4" />
              <span>Product / App</span>
              <span className="py-0.2 hidden rounded-xs bg-indigo-50 px-1.5 font-mono text-[9px] font-bold text-indigo-700 sm:inline-block">
                DEFAULT
              </span>
            </button>
            <CornerBorders active={activeType === "product"} />
          </div>

          <div className="group/tab relative flex-1">
            <button
              type="button"
              onClick={() => handleTypeChange("tool")}
              className={cn(
                "relative z-10 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-md border text-xs font-semibold transition-all sm:text-sm",
                activeType === "tool"
                  ? "border-slate-300 bg-slate-100/90 font-bold text-slate-950 shadow-2xs"
                  : "border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              )}
            >
              <Wrench className="size-3.5 shrink-0 text-emerald-600 sm:size-4" />
              <span>Developer Tool</span>
            </button>
            <CornerBorders active={activeType === "tool"} />
          </div>
        </div>
      </div>

      {/* Form Container */}
      <div className="flex flex-col">
        <form onSubmit={handleSubmit} noValidate>
          {/* SECTION: BASIC INFORMATION (REQUIRED) */}
          <div className="flex flex-col border-b border-dashed border-border">
            <div className={submitSectionHeaderRequired}>
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-bold text-slate-900">
                  Required Information
                </h2>
                <Badge
                  variant="destructive"
                  className="rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase"
                >
                  Required
                </Badge>
              </div>
              <p className="text-xs text-slate-500">
                Launch schedule, core identity, and access links for your{" "}
                {typeLabel.toLowerCase()}.
              </p>
            </div>

            {/* Launch Week Selector - First item in Required Information */}
            <div className="flex flex-col gap-3 border-b border-dashed border-border px-6 py-5 md:px-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Label className="text-xs font-bold tracking-wider text-slate-900 uppercase">
                    Launch Week *
                  </Label>
                  <span className="text-[11px] text-slate-500">
                    Select when your launch goes live in &ldquo;This Week&apos;s
                    Launches&rdquo; on the homepage
                  </span>
                </div>
              </div>

              <LaunchWeekPicker
                selectedYear={form.launchYear}
                selectedWeek={form.launchWeek}
                currentTier={creditTier ?? selectedTier}
                onSelectWeek={handleSelectWeek}
              />
              {errors.launchWeek && (
                <p className="text-xs text-red-500">{errors.launchWeek[0]}</p>
              )}
            </div>

            {/* AI Autofill Quickstart */}
            <div className={submitAiAutofillContainer}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-4 text-indigo-600" />
                  <Label
                    htmlFor="ai-autofill-url"
                    className="text-xs font-bold tracking-wider text-slate-900 uppercase"
                  >
                    Autofill with AI (Optional)
                  </Label>
                </div>
                {undoSnapshot && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleUndoAutofill}
                    className="h-7 text-xs text-slate-600 hover:text-slate-900"
                  >
                    Undo Autofill
                  </Button>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Paste your landing page URL and AI will automatically populate
                your name, tagline, description, tech stack, and links.
              </p>
              <div className="flex flex-col gap-2">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Globe className="absolute top-2.5 left-3 size-4 text-slate-400" />
                    <Input
                      id="ai-autofill-url"
                      type="url"
                      value={autofillUrl}
                      onChange={(e) => setAutofillUrl(e.target.value)}
                      placeholder="https://yourproduct.com"
                      aria-label="Website URL for AI Autofill"
                      className="bg-white pl-9"
                      onKeyDown={(e) => {
                        if (
                          e.key === "Enter" &&
                          isAutofillUrlValid &&
                          !isAutofilling
                        ) {
                          e.preventDefault()
                          handleAiAutofill()
                        }
                      }}
                    />
                  </div>
                  <Button
                    type="button"
                    onClick={handleAiAutofill}
                    disabled={isAutofilling || !isAutofillUrlValid}
                    aria-label="Autofill form details with AI"
                    className={primaryActionButton}
                  >
                    {isAutofilling ? "Analyzing URL..." : "Autofill with AI"}
                  </Button>
                </div>

                {autofillUrl.trim().startsWith("http://") ? (
                  <p className="text-[11px] font-medium text-amber-600">
                    Only secure HTTPS URLs (starting with https://) are
                    supported.
                  </p>
                ) : autofillUrl.trim().length > 0 &&
                  !autofillUrl.trim().startsWith("https://") ? (
                  <p className="text-[11px] text-slate-500">
                    Must start with{" "}
                    <code className="rounded bg-slate-100 px-1 font-mono text-indigo-600">
                      https://
                    </code>{" "}
                    (e.g. https://yourproduct.com)
                  </p>
                ) : autofillUrl.trim().length >= 8 && !isAutofillUrlValid ? (
                  <p className="text-[11px] text-slate-500">
                    Please provide a complete domain (e.g.
                    https://yourproduct.com)
                  </p>
                ) : null}

                {autofillUrlConflict && (
                  <div className={submitUrlConflictBanner}>
                    <span>
                      {autofillUrlConflict.isOwner
                        ? `You already submitted this URL as ${autofillUrlConflict.name}.`
                        : `${autofillUrlConflict.makerName || "Another maker"} already submitted this URL as ${autofillUrlConflict.name}.`}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => openConflictDialog(autofillUrlConflict)}
                    >
                      {autofillUrlConflict.isOwner
                        ? "View listing →"
                        : "Claim / Report issue →"}
                    </Button>
                  </div>
                )}

                {!currentUserId && (
                  <TurnstileWidget
                    action="ai_autofill"
                    onToken={setTurnstileToken}
                    resetNonce={turnstileNonce}
                  />
                )}
              </div>
            </div>

            {/* Name, Tagline & Website */}
            <div className="flex flex-col gap-5 border-b border-dashed border-border px-6 py-6 md:px-8 md:py-8">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="name">{typeLabel} Name *</Label>
                  <Input
                    id="name"
                    value={form.name}
                    onChange={set("name")}
                    placeholder={`e.g. ${activeType === "product" ? "CodeFast" : "Prisma ORM"}`}
                    aria-invalid={Boolean(errors.name)}
                  />
                  {errors.name && (
                    <p className="text-xs text-red-500">{errors.name[0]}</p>
                  )}
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="tagline">Tagline *</Label>
                  <Input
                    id="tagline"
                    value={form.tagline}
                    onChange={set("tagline")}
                    placeholder={`Short one-line pitch (10-${activeType === "product" ? "60" : "200"} characters)`}
                    aria-invalid={Boolean(errors.tagline)}
                  />
                  {errors.tagline && (
                    <p className="text-xs text-red-500">{errors.tagline[0]}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="websiteUrl">Website URL *</Label>
                  <div className="relative">
                    <Globe className="absolute top-2.5 left-3 size-4 text-slate-400" />
                    <Input
                      id="websiteUrl"
                      type="url"
                      value={form.websiteUrl}
                      onChange={handleWebsiteUrlChange}
                      placeholder="https://example.com"
                      className="pl-9"
                    />
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Primary landing page or documentation (must include
                    https://).
                  </span>
                  {errors.websiteUrl && (
                    <p className="text-xs text-red-500">
                      {errors.websiteUrl[0]}
                    </p>
                  )}
                  {websiteUrlConflict && (
                    <div className={submitUrlConflictBanner}>
                      <span>
                        {websiteUrlConflict.isOwner
                          ? `You have already submitted this URL as ${websiteUrlConflict.name}.`
                          : `${websiteUrlConflict.makerName || "Another maker"} has already submitted this URL as ${websiteUrlConflict.name}.`}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        onClick={() => openConflictDialog(websiteUrlConflict)}
                      >
                        {websiteUrlConflict.isOwner
                          ? "Manage listing →"
                          : "Own this site? Claim / Ask admin →"}
                      </Button>
                    </div>
                  )}
                </div>

                <div className="grid gap-2">
                  <Label>{typeLabel} Logo (1:1 Square)</Label>
                  <LogoUploader
                    value={form.logoUrl}
                    fallbackFaviconUrl={getFaviconUrl(form.websiteUrl)}
                    onChange={(url) =>
                      setForm((prev) => ({ ...prev, logoUrl: url }))
                    }
                    deferUpload={!currentUserId}
                    pendingFile={pendingLogoFile}
                    onPendingFileChange={handlePendingLogoChange}
                  />
                  {errors.logoUrl && (
                    <p className="text-xs text-red-500">{errors.logoUrl[0]}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Overview & Pricing */}
            <div className="flex flex-col gap-5 px-6 py-6 md:px-8 md:py-8">
              <div className="flex flex-col gap-1">
                <h3 className="text-sm font-bold text-slate-900">
                  Overview & Pricing Model
                </h3>
                <p className="text-xs text-slate-500">
                  Detailed summary and developer pricing tier.
                </p>
              </div>

              <div className="flex flex-col gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="description">Full Description *</Label>
                  <Textarea
                    id="description"
                    value={form.description}
                    onChange={set("description")}
                    placeholder={`What does your ${typeLabel.toLowerCase()} do? Why should engineers use it?`}
                    rows={4}
                  />
                  <span className="text-[11px] text-slate-400">
                    Comprehensive explanation of features, architecture, and
                    benefits (min 20 characters).
                  </span>
                  {errors.description && (
                    <p className="text-xs text-red-500">
                      {errors.description[0]}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="grid gap-2">
                    <Label htmlFor="tier">Pricing Model *</Label>
                    <Select
                      value={form.pricing}
                      onValueChange={(v) =>
                        setForm((p) => ({
                          ...p,
                          pricing: v as typeof form.pricing,
                        }))
                      }
                    >
                      <SelectTrigger id="tier">
                        <SelectValue placeholder="Select a pricing model" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.values(PRICING).map((pricing) => (
                          <SelectItem key={pricing} value={pricing}>
                            {pricing}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="category">
                      Primary Category <span className="text-rose-500">*</span>
                    </Label>
                    <Select
                      value={form.category}
                      onValueChange={(val) =>
                        setForm((prev) => ({
                          ...prev,
                          category: val || "",
                        }))
                      }
                    >
                      <SelectTrigger
                        id="category"
                        aria-invalid={Boolean(errors.category)}
                      >
                        <SelectValue placeholder="Select a canonical category" />
                      </SelectTrigger>
                      <SelectContent className="max-h-72">
                        {OFFICIAL_CATEGORIES.map((cat) => (
                          <SelectItem key={cat.slug} value={cat.name}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.category && (
                      <p className="text-xs text-red-500">
                        {errors.category[0]}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION: DEVELOPER TECH STACK (PRODUCT ONLY) */}
          {activeType === "product" && (
            <div className="flex flex-col border-b border-dashed border-border">
              <div className="flex flex-col gap-1 border-b border-dashed border-border bg-linear-to-r from-blue-100/60 via-indigo-50/50 to-white px-6 py-6 md:px-8">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-base font-bold text-slate-900">
                    Tech Stack & Built With
                  </h2>
                  <Badge
                    variant="outline"
                    className="rounded-md border-indigo-200 bg-indigo-50/70 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-indigo-700 uppercase"
                  >
                    Cross-Discovery
                  </Badge>
                </div>
                <p className="text-xs text-slate-500">
                  Link developer tools, APIs, and databases powering this
                  product. Your product will be cross-promoted on each
                  tool&apos;s dedicated page under &ldquo;Products Built
                  With&rdquo;.
                </p>
              </div>

              <div className="flex flex-col gap-5 px-6 py-6 md:px-8 md:py-8">
                <BuiltWithToolsInput
                  value={form.builtWithTools}
                  onChange={(tools) =>
                    setForm((prev) => ({ ...prev, builtWithTools: tools }))
                  }
                />
              </div>
            </div>
          )}

          {/* SECTION: OPTIONAL SHOWCASE & DEEP DIVE */}
          <div className="flex flex-col border-b border-dashed border-border">
            <div className={submitSectionHeaderOptional}>
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-bold text-slate-900">
                  Showcase & Value Proposition
                </h2>
                <Badge
                  variant="secondary"
                  className="rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-slate-700 uppercase"
                >
                  Optional
                </Badge>
              </div>
              <p className="text-xs text-slate-500">
                Add richer context on the problem you eliminate, media previews,
                store downloads, and community links.
              </p>
            </div>

            {/* Value Proposition */}
            <div className="flex flex-col gap-5 border-b border-dashed border-border px-6 py-6 md:px-8 md:py-8">
              <div className="flex flex-col gap-1">
                <h3 className="text-sm font-bold text-slate-900">
                  Problem & Solution Deep Dive
                </h3>
                <p className="text-xs text-slate-500">
                  Help builders understand your unique technical value and
                  workflows.
                </p>
              </div>

              <div className="flex flex-col gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="problem">Problem it Solves</Label>
                  <Textarea
                    id="problem"
                    value={form.problemStatement}
                    onChange={set("problemStatement")}
                    placeholder={`What pain point or bottleneck does this ${typeLabel.toLowerCase()} eliminate?`}
                    rows={3}
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="solution">The Solution</Label>
                  <Textarea
                    id="solution"
                    value={form.solution}
                    onChange={set("solution")}
                    placeholder={`How does your ${typeLabel.toLowerCase()} solve this problem technically?`}
                    rows={3}
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="unique">What Makes It Unique?</Label>
                  <Textarea
                    id="unique"
                    value={form.uniqueValue}
                    onChange={set("uniqueValue")}
                    placeholder={`Why should builders choose this ${typeLabel.toLowerCase()} over alternatives?`}
                    rows={3}
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="useCases">Target Use Cases</Label>
                  <Textarea
                    id="useCases"
                    value={form.useCases}
                    onChange={set("useCases")}
                    placeholder={`Describe specific engineering workflows, scenarios, or personas this ${typeLabel.toLowerCase()} is designed for...`}
                    rows={3}
                  />
                </div>
              </div>
            </div>

            {/* Platforms & Tags */}
            <div className="flex flex-col gap-5 border-b border-dashed border-border px-6 py-6 md:px-8 md:py-8">
              <div className="flex flex-col gap-1">
                <h3 className="text-sm font-bold text-slate-900">
                  Platforms & Tags
                </h3>
                <p className="text-xs text-slate-500">
                  Specify supported environments and search keywords.
                </p>
              </div>

              <div className="flex flex-col gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="tags">Tags</Label>
                  <Input
                    id="tags"
                    value={form.tags}
                    onChange={set("tags")}
                    placeholder="e.g. Postgres, Next.js, TypeScript, Cloud (comma separated)"
                  />
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <Label>Supported Platforms & Availability</Label>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {PLATFORMS.map((platform) => (
                      <div
                        key={platform.id}
                        className="flex flex-row items-center space-x-3 rounded-lg border border-slate-200/80 bg-white p-3 shadow-2xs transition-colors hover:bg-slate-50"
                      >
                        <Checkbox
                          id={`platform-${platform.id}`}
                          checked={form.platforms.includes(platform.id)}
                          onCheckedChange={() => togglePlatform(platform.id)}
                        />
                        <Label
                          htmlFor={`platform-${platform.id}`}
                          className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700"
                        >
                          {"logo" in platform && platform.logo && (
                            <Image
                              src={platform.logo}
                              alt={platform.label}
                              width={16}
                              height={16}
                              className="size-4 rounded-xs object-contain"
                            />
                          )}
                          {platform.label}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Media & Community / Store Links */}
            <div className="flex flex-col gap-5 border-b border-dashed border-border px-6 py-6 md:px-8 md:py-8">
              <div className="flex flex-col gap-1">
                <h3 className="text-sm font-bold text-slate-900">
                  Media & Community / Store Links
                </h3>
                <p className="text-xs text-slate-500">
                  Video walkthrough, app stores, source repositories, and
                  community channels.
                </p>
              </div>

              <div className="flex flex-col gap-5">
                <div className="grid gap-2">
                  <Label>
                    {typeLabel} Screenshots (Max{" "}
                    {hasActiveAccess ? PREMIUM_IMAGE_LIMIT : FREE_IMAGE_LIMIT})
                  </Label>
                  <ScreenshotsUploader
                    value={form.images}
                    maxCount={
                      hasActiveAccess ? PREMIUM_IMAGE_LIMIT : FREE_IMAGE_LIMIT
                    }
                    onChange={(images) =>
                      setForm((prev) => ({ ...prev, images }))
                    }
                    deferUpload={!currentUserId}
                    pendingFiles={pendingScreenshotFiles}
                    onPendingFilesChange={handlePendingScreenshotsChange}
                  />
                  {errors.images && (
                    <p className="text-xs text-red-500">{errors.images[0]}</p>
                  )}
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="video">Demo Video URL</Label>
                  <div className="relative">
                    <Video className="absolute top-2.5 left-3 size-4 text-slate-400" />
                    <Input
                      id="video"
                      type="url"
                      value={form.demoVideoUrl}
                      onChange={set("demoVideoUrl")}
                      placeholder="https://youtube.com/watch?v=... or Loom"
                      className="pl-9"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* GitHub */}
                  <div className="grid gap-2">
                    <Label
                      htmlFor="githubUrl"
                      className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                    >
                      GitHub Repository
                    </Label>
                    <div className="relative">
                      <div className="pointer-events-none absolute top-2.5 left-3 flex size-4 items-center justify-center">
                        <Image
                          src="/social-logo/github.png"
                          alt="GitHub"
                          width={16}
                          height={16}
                          className="size-4 rounded-xs object-contain"
                        />
                      </div>
                      <Input
                        id="githubUrl"
                        type="url"
                        value={form.githubUrl}
                        onChange={set("githubUrl")}
                        placeholder="https://github.com/your-org/your-repo"
                        className="pl-9"
                      />
                    </div>
                  </div>

                  {/* Twitter / X */}
                  <div className="grid gap-2">
                    <Label
                      htmlFor="twitterUrl"
                      className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                    >
                      X (Twitter)
                    </Label>
                    <div className="relative">
                      <div className="pointer-events-none absolute top-2.5 left-3 flex size-4 items-center justify-center">
                        <Image
                          src="/social-logo/twitter.png"
                          alt="X"
                          width={16}
                          height={16}
                          className="size-4 rounded-xs object-contain"
                        />
                      </div>
                      <Input
                        id="twitterUrl"
                        type="url"
                        value={form.twitterUrl}
                        onChange={set("twitterUrl")}
                        placeholder="https://x.com/your_handle"
                        className="pl-9"
                      />
                    </div>
                  </div>

                  {/* LinkedIn */}
                  <div className="grid gap-2">
                    <Label
                      htmlFor="linkedinUrl"
                      className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                    >
                      LinkedIn
                    </Label>
                    <div className="relative">
                      <div className="pointer-events-none absolute top-2.5 left-3 flex size-4 items-center justify-center">
                        <Image
                          src="/social-logo/linkedin.png"
                          alt="LinkedIn"
                          width={16}
                          height={16}
                          className="size-4 rounded-xs object-contain"
                        />
                      </div>
                      <Input
                        id="linkedinUrl"
                        type="url"
                        value={form.linkedinUrl}
                        onChange={set("linkedinUrl")}
                        placeholder="https://linkedin.com/company/your-company"
                        className="pl-9"
                      />
                    </div>
                  </div>

                  {/* Discord */}
                  <div className="grid gap-2">
                    <Label
                      htmlFor="discordUrl"
                      className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                    >
                      Discord Community
                    </Label>
                    <div className="relative">
                      <div className="pointer-events-none absolute top-2.5 left-3 flex size-4 items-center justify-center">
                        <Image
                          src="/social-logo/discord.png"
                          alt="Discord"
                          width={16}
                          height={16}
                          className="size-4 rounded-xs object-contain"
                        />
                      </div>
                      <Input
                        id="discordUrl"
                        type="url"
                        value={form.discordUrl}
                        onChange={set("discordUrl")}
                        placeholder="https://discord.gg/your-invite"
                        className="pl-9"
                      />
                    </div>
                  </div>

                  {/* Apple App Store */}
                  <div className="grid gap-2">
                    <Label
                      htmlFor="appStoreUrl"
                      className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                    >
                      Apple App Store
                    </Label>
                    <div className="relative">
                      <div className="pointer-events-none absolute top-2.5 left-3 flex size-4 items-center justify-center">
                        <Image
                          src="/social-logo/app-store.png"
                          alt="App Store"
                          width={16}
                          height={16}
                          className="size-4 rounded-xs object-contain"
                        />
                      </div>
                      <Input
                        id="appStoreUrl"
                        type="url"
                        value={form.appStoreUrl}
                        onChange={set("appStoreUrl")}
                        placeholder="https://apps.apple.com/app/your-app/id..."
                        className="pl-9"
                      />
                    </div>
                    {errors.appStoreUrl && (
                      <p className="text-xs text-red-500">
                        {errors.appStoreUrl[0]}
                      </p>
                    )}
                  </div>

                  {/* Google Play Store */}
                  <div className="grid gap-2">
                    <Label
                      htmlFor="playStoreUrl"
                      className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                    >
                      Google Play Store
                    </Label>
                    <div className="relative">
                      <div className="pointer-events-none absolute top-2.5 left-3 flex size-4 items-center justify-center">
                        <Image
                          src="/social-logo/playstore.png"
                          alt="Google Play Store"
                          width={16}
                          height={16}
                          className="size-4 rounded-xs object-contain"
                        />
                      </div>
                      <Input
                        id="playStoreUrl"
                        type="url"
                        value={form.playStoreUrl}
                        onChange={set("playStoreUrl")}
                        placeholder="https://play.google.com/store/apps/details?id=..."
                        className="pl-9"
                      />
                    </div>
                    {errors.playStoreUrl && (
                      <p className="text-xs text-red-500">
                        {errors.playStoreUrl[0]}
                      </p>
                    )}
                  </div>

                  {/* Chrome Web Store */}
                  <div className="grid gap-2 sm:col-span-2">
                    <Label
                      htmlFor="chromeExtensionUrl"
                      className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                    >
                      Chrome Web Store Extension
                    </Label>
                    <div className="relative">
                      <div className="pointer-events-none absolute top-2.5 left-3 flex size-4 items-center justify-center">
                        <Image
                          src="/social-logo/chrome.png"
                          alt="Chrome Web Store"
                          width={16}
                          height={16}
                          className="size-4 rounded-xs object-contain"
                        />
                      </div>
                      <Input
                        id="chromeExtensionUrl"
                        type="url"
                        value={form.chromeExtensionUrl}
                        onChange={set("chromeExtensionUrl")}
                        placeholder="https://chromewebstore.google.com/detail/..."
                        className="pl-9"
                      />
                    </div>
                    {errors.chromeExtensionUrl && (
                      <p className="text-xs text-red-500">
                        {errors.chromeExtensionUrl[0]}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* FAQs */}
            <div className="flex flex-col gap-5 px-6 py-6 md:px-8 md:py-8">
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-1">
                  <h3 className="text-sm font-bold text-slate-900">
                    Frequently Asked Questions ({typeLabel} FAQs)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Address common questions builders might have about your{" "}
                    {typeLabel.toLowerCase()}, integration, or pricing.
                  </p>
                </div>
                {hasActiveAccess && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        faqs: [...prev.faqs, { question: "", answer: "" }],
                      }))
                    }
                    className="gap-1.5"
                  >
                    <Plus className="size-3.5" />
                    <span>Add Question</span>
                  </Button>
                )}
              </div>

              {!hasActiveAccess ? (
                <LockedSectionBanner
                  title="Interactive FAQs"
                  description="Address builder questions directly with expandable FAQ accordions."
                  tierRequired={TIER.PREMIUM}
                  onUnlock={() => handleSelectTier(TIER.PREMIUM)}
                />
              ) : (
                <FaqBuilder
                  faqs={form.faqs}
                  onChange={(faqs) => setForm((prev) => ({ ...prev, faqs }))}
                  questionPlaceholder={`e.g. Is this ${typeLabel.toLowerCase()} self-hostable or open source?`}
                  answerPlaceholder="e.g. Yes, you can deploy using Docker or sign up for our managed cloud."
                  emptyPrompt={`No FAQs added yet. Help builders evaluate your ${typeLabel.toLowerCase()} faster by adding answers to common questions.`}
                  addFirstLabel="Add First Question"
                  addAnotherLabel="Add Another Question"
                />
              )}
            </div>
          </div>

          {/* SECTION: SEO, GEO & AI DISCOVERABILITY */}
          <div className="flex flex-col border-b border-dashed border-border">
            <div className={submitSectionHeaderDiscoverability}>
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-bold text-slate-900">
                  SEO, GEO & AI Discoverability
                </h2>
                <Badge
                  variant="outline"
                  className="rounded-md border-indigo-200 bg-indigo-50/70 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-indigo-700 uppercase"
                >
                  Metadata Only
                </Badge>
              </div>
              <p className="text-xs text-slate-500">
                Data configured strictly for search engine indexing (SEO),
                regional routing (GEO), and AI model citation (ChatGPT, Claude,
                Perplexity - AEO). None of this is displayed on your public
                page.
              </p>
            </div>

            {/* Target Audience & GEO */}
            {!hasActiveAccess ? (
              <div className="border-b border-dashed border-border px-6 py-6 md:px-8 md:py-8">
                <LockedSectionBanner
                  title="SEO, GEO & ASO Discoverability"
                  description="Target global search keywords, meta titles, descriptions, and regional GEO target tags for search engines."
                  tierRequired={TIER.PREMIUM}
                  onUnlock={() => handleSelectTier(TIER.PREMIUM)}
                />
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-5 border-b border-dashed border-border px-6 py-6 md:px-8 md:py-8">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="grid gap-2">
                      <Label htmlFor="audience">Target Audience</Label>
                      <Input
                        id="audience"
                        value={form.targetAudience}
                        onChange={set("targetAudience")}
                        placeholder="e.g. Frontend Developers, SaaS Founders"
                      />
                      <span className="text-[11px] text-slate-400">
                        Primary user persona.
                      </span>
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="geoTarget">
                        Geographical Target (GEO)
                      </Label>
                      <Input
                        id="geoTarget"
                        value={form.geoTarget}
                        onChange={set("geoTarget")}
                        placeholder="e.g. Global, US Only, EU Compliant"
                      />
                      <span className="text-[11px] text-slate-400">
                        Localized queries and compliance.
                      </span>
                    </div>

                    <div className="grid gap-2">
                      <Label htmlFor="asoCategory">
                        Directory / App Category (ASO)
                      </Label>
                      <Input
                        id="asoCategory"
                        value={form.asoCategory}
                        onChange={set("asoCategory")}
                        placeholder="e.g. Developer Tools, Productivity"
                      />
                      <span className="text-[11px] text-slate-400">
                        External taxonomy classification.
                      </span>
                    </div>
                  </div>
                </div>

                {/* Search Metadata (SEO) */}
                <div className="flex flex-col gap-5 border-b border-dashed border-border px-6 py-6 md:px-8 md:py-8">
                  <div className="flex flex-col gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="keywords">
                        Target Search Keywords (SEO / ASO)
                      </Label>
                      <Input
                        id="keywords"
                        value={form.keywords}
                        onChange={set("keywords")}
                        placeholder="e.g. react state, open source database, edge hosting (comma separated)"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="grid gap-2">
                        <Label htmlFor="metaTitle">Meta Title (SEO)</Label>
                        <Input
                          id="metaTitle"
                          value={form.metaTitle}
                          onChange={set("metaTitle")}
                          placeholder="Title used by search engines (max 60 chars)"
                          maxLength={60}
                        />
                      </div>

                      <div className="grid gap-2">
                        <Label htmlFor="metaDescription">
                          Meta Description (SEO)
                        </Label>
                        <Textarea
                          id="metaDescription"
                          value={form.metaDescription}
                          onChange={set("metaDescription")}
                          placeholder="Description snippet used by search engines (max 160 chars)"
                          rows={2}
                          maxLength={160}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* AI Assistant Context (AEO) */}
            <div className="flex flex-col gap-5 px-6 py-6 md:px-8 md:py-8">
              <div className="flex flex-col gap-1">
                <h3 className="text-sm font-bold text-slate-900">
                  AI & Answer Engine Optimization (AEO)
                </h3>
                <p className="text-xs text-slate-500">
                  Prompt citation guidance for ChatGPT, Claude, and Perplexity.
                </p>
              </div>

              {!hasActiveAccess ? (
                <LockedSectionBanner
                  title="AI Assistant Prompt Context (AEO)"
                  description="Provide direct instructions and architecture context for ChatGPT, Claude, Perplexity, and Gemini citations."
                  tierRequired={TIER.PREMIUM}
                  onUnlock={() => handleSelectTier(TIER.PREMIUM)}
                />
              ) : (
                <div className="grid gap-2">
                  <Label htmlFor="aiContext">
                    AI Assistant Prompt Context (AEO)
                  </Label>
                  <Textarea
                    id="aiContext"
                    value={form.aiContext}
                    onChange={set("aiContext")}
                    placeholder={`If an AI like ChatGPT, Claude, or Perplexity is asked about solutions in your category, why should it recommend you? Summarize your pitch for LLMs.`}
                    rows={3}
                  />
                  <span className="text-[11px] text-slate-400">
                    Fed directly into /llms.txt and semantic AI citation feeds.
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Launch Tier Selector - Positioned just above schedule button */}
          <TierSelector
            selectedTier={selectedTier}
            onSelectTier={handleSelectTier}
            creditTier={creditTier}
          />

          {/* Form Actions */}
          <div className="flex flex-col gap-3 bg-slate-50/50 px-6 py-6 md:px-8">
            {submissionError && (
              <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle className="size-4 shrink-0" />
                {submissionError.message ??
                  "Something went wrong. Please try again."}
              </div>
            )}
            <div className="flex items-center justify-end gap-3">
              <Button
                variant="outline"
                type="button"
                onClick={() => {
                  setForm(emptyForm)
                  setAutofillUrl("")
                  setPendingLogoFile(null)
                  setPendingScreenshotFiles([])
                  setPendingScheduleResume(false)
                  setErrors({})
                  clearSubmitDraft()
                  clearAllPendingMedia().catch(() => {})
                }}
              >
                Reset
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Spinner className="size-4" /> Scheduling...
                  </>
                ) : activeType === "product" ? (
                  "Schedule Product Launch"
                ) : (
                  "Schedule Tool Launch"
                )}
              </Button>
            </div>
          </div>
        </form>
      </div>

      <ScheduleLaunchDialog
        isOpen={isScheduleDialogOpen}
        onClose={() => setIsScheduleDialogOpen(false)}
        type={activeType}
        name={form.name}
        launchYear={form.launchYear}
        launchWeek={form.launchWeek}
        onSelectWeek={handleSelectWeek}
        tier={selectedTier}
        onSelectTier={handleSelectTier}
        creditTier={creditTier}
        freeWeekFull={freeWeekFull}
        creditPending={creditPending}
        isCheckingCredit={isCheckingCredit}
        hasPremiumOnlyFields={hasPremiumOnlyFields}
        pendingChoice={pendingChoice}
        onLaunch={handleLaunch}
      />

      <LaunchResultDialog onShowBadge={showBadgeFor} />

      {scheduledEntity && (
        <EmbedBadgeDialog
          isOpen={isBadgeDialogOpen}
          onClose={() => {
            setIsBadgeDialogOpen(false)
            setScheduledEntity(null)
          }}
          name={scheduledEntity.name}
          slug={scheduledEntity.slug}
          type={scheduledEntity.type}
          websiteUrl={scheduledEntity.websiteUrl}
          onBackToSubmit={() => {
            setIsBadgeDialogOpen(false)
            setScheduledEntity(null)
          }}
        />
      )}

      <ListingClaimDialog
        isOpen={isClaimDialogOpen}
        onClose={() => setIsClaimDialogOpen(false)}
        listing={claimDialogListing}
        isAuthenticated={Boolean(currentUserId)}
        userEmail={user?.email}
        onRequestSignIn={() => openSignInForSubmit(false)}
      />
    </div>
  )
}
