"use client"

import { LISTING_EDIT_MESSAGE, SUBMISSION_STATUS } from "@/constants/moderation"
import { ListingReviewNotice, type ListingReviewSummary } from "@/components/dashboard/listing-review-notice"
import { StoredFieldsNotice } from "@/components/dashboard/stored-fields-notice"
import {
  getFieldsToRestore,
  type PremiumFields,
} from "@/utils/submit/premium-fields"
import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  ArrowLeft,
  Save,
  Loader2,
  Plus,
  Trash2,
  ExternalLink,
  CheckCircle2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ROUTES } from "@/constants/routes"
import { PRICING, type Pricing } from "@/constants/plans"
import { OFFICIAL_CATEGORIES, getCanonicalCategory } from "@/constants/categories"
import { UpgradeTierDialog } from "@/components/dashboard/upgrade-tier-dialog"
import { useUpdateProduct } from "@/hooks/products/use-update-product"
import {
  dashboardPageContainer,
  dashboardFormSection,
  dashboardFormSectionTitle,
  dashboardFormSectionSubtitle,
} from "@/utils/dashboard/styles"
import { LogoUploader } from "@/components/shared/logo-uploader"
import { ScreenshotsUploader } from "@/components/shared/screenshots-uploader"
import { getFaviconUrl } from "@/utils/urls"
import type { DbProduct } from "@/types/entities"

interface ProductEditFormProps {
  product: DbProduct & {
    categoryName?: string
    faqs?: Array<{ id?: string; question: string; answer: string }>
    launchYear?: number | null
    launchWeek?: number | null
  }
  review: ListingReviewSummary
}

export const ProductEditForm = ({ product, review }: ProductEditFormProps) => {
  const isResubmit = review.status === SUBMISSION_STATUS.REJECTED
  const saveLabel = isResubmit ? LISTING_EDIT_MESSAGE.RESUBMIT : "Save Changes"
  const router = useRouter()
  const updateMutation = useUpdateProduct(product.slug)

  const [name, setName] = useState<string>(product.name || "")
  const [tagline, setTagline] = useState<string>(product.tagline || "")
  const [description, setDescription] = useState<string>(
    product.description || ""
  )
  const [websiteUrl, setWebsiteUrl] = useState<string>(product.websiteUrl || "")
  const [logoUrl, setLogoUrl] = useState(product.logoUrl || "")
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false)
  const isFree = product.tier === "free"
  const [images, setImages] = useState<string[]>(product.images || [])
  const [category, setCategory] = useState(
    getCanonicalCategory(product.category || product.categoryName || "")?.name ||
      product.category ||
      product.categoryName ||
      ""
  )
  const [tags, setTags] = useState(product.tags?.join(", ") || "")
  const [pricing, setPricing] = useState(product.pricing || "Free")

  // Deep dive
  const [problemStatement, setProblemStatement] = useState(
    product.problemStatement || ""
  )
  const [solution, setSolution] = useState(product.solution || "")
  const [uniqueValue, setUniqueValue] = useState(product.uniqueValue || "")
  const [useCases, setUseCases] = useState(product.useCases || "")

  // Social & Store Links
  const [githubUrl, setGithubUrl] = useState(product.githubUrl || "")
  const [twitterUrl, setTwitterUrl] = useState(product.twitterUrl || "")
  const [linkedinUrl, setLinkedinUrl] = useState(product.linkedinUrl || "")
  const [discordUrl, setDiscordUrl] = useState(product.discordUrl || "")
  const [demoVideoUrl, setDemoVideoUrl] = useState(product.demoVideoUrl || "")
  const [appStoreUrl, setAppStoreUrl] = useState(product.appStoreUrl || "")
  const [playStoreUrl, setPlayStoreUrl] = useState(product.playStoreUrl || "")
  const [chromeExtensionUrl, setChromeExtensionUrl] = useState(
    product.chromeExtensionUrl || ""
  )

  // FAQs
  const [faqs, setFaqs] = useState<Array<{ question: string; answer: string }>>(
    product.faqs?.map((f) => ({ question: f.question, answer: f.answer })) || []
  )

  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // Unsaved changes in the form win over the restored values, like saved ones do.
  const showRestoredFields = (restored: PremiumFields) => {
    setImages(
      (current) =>
        getFieldsToRestore(restored, { images: current }).images ?? current
    )
    setFaqs(
      (current) =>
        getFieldsToRestore(restored, { faqs: current }).faqs ?? current
    )
  }

  const addFaq = () => {
    setFaqs((prev) => [...prev, { question: "", answer: "" }])
  }

  const removeFaq = (index: number) => {
    setFaqs((prev) => prev.filter((_, i) => i !== index))
  }

  const updateFaq = (
    index: number,
    field: "question" | "answer",
    value: string
  ) => {
    setFaqs((prev) =>
      prev.map((f, i) => (i === index ? { ...f, [field]: value } : f))
    )
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setSuccessMessage(null)

    if (
      !name.trim() ||
      !tagline.trim() ||
      !description.trim() ||
      !websiteUrl.trim()
    ) {
      setErrorMessage(
        "Please fill in all required fields (Name, Tagline, Description, Website URL)."
      )
      return
    }

    const payload = {
      name: name.trim(),
      tagline: tagline.trim(),
      description: description.trim(),
      websiteUrl: websiteUrl.trim(),
      logoUrl: logoUrl.trim() || undefined,
      images,
      category: category.trim() || undefined,
      pricing,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      problemStatement: problemStatement.trim() || undefined,
      solution: solution.trim() || undefined,
      uniqueValue: uniqueValue.trim() || undefined,
      useCases: useCases.trim() || undefined,
      githubUrl: githubUrl.trim() || undefined,
      twitterUrl: twitterUrl.trim() || undefined,
      linkedinUrl: linkedinUrl.trim() || undefined,
      discordUrl: discordUrl.trim() || undefined,
      demoVideoUrl: demoVideoUrl.trim() || undefined,
      appStoreUrl: appStoreUrl.trim() || undefined,
      playStoreUrl: playStoreUrl.trim() || undefined,
      chromeExtensionUrl: chromeExtensionUrl.trim() || undefined,
      faqs: faqs.filter((f) => f.question.trim() && f.answer.trim()),
    }

    updateMutation.mutate(payload, {
      onSuccess: ({ revisionPending }) => {
        setSuccessMessage(
          revisionPending
            ? LISTING_EDIT_MESSAGE.QUEUED
            : isResubmit
              ? LISTING_EDIT_MESSAGE.RESUBMITTED
              : LISTING_EDIT_MESSAGE.APPLIED
        )
        setTimeout(() => {
          router.push(ROUTES.DASHBOARD_PRODUCTS)
        }, 1200)
      },
      onError: (err: any) => {
        const msg =
          err?.response?.data?.error ||
          err?.message ||
          "Failed to update product."
        setErrorMessage(msg)
      },
    })
  }

  return (
    <div className={dashboardPageContainer}>
      <form onSubmit={handleSubmit} className="flex flex-col">
        {/* Top Header */}
        <div className="flex flex-col gap-4 border-b border-dashed border-border bg-white px-6 py-6 sm:flex-row sm:items-center sm:justify-between md:px-8">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1 border-slate-200 text-xs text-slate-700"
              render={<Link href={ROUTES.DASHBOARD_PRODUCTS} />}
            >
              <ArrowLeft className="size-3.5" />
              <span>Back</span>
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold tracking-widest text-[#a06138] uppercase">
                  Product Editor
                </span>
                <Badge variant="outline" className="border-dashed text-[10px]">
                  {product.tier}
                </Badge>
              </div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 md:text-2xl">
                Edit {product.name}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              render={
                <Link href={ROUTES.PRODUCT(product.slug)} target="_blank" />
              }
            >
              <span>Preview Live</span>
              <ExternalLink className="ml-1 size-3 text-slate-400" />
            </Button>

            <Button
              type="submit"
              size="sm"
              disabled={updateMutation.isPending}
              className="h-8 gap-1.5 bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800"
            >
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="size-3.5" />
                  <span>{saveLabel}</span>
                </>
              )}
            </Button>
          </div>
        </div>

        {errorMessage && (
          <div className="border-b border-rose-200 bg-rose-50 px-6 py-3 text-xs font-semibold text-rose-800 md:px-8">
            {errorMessage}
          </div>
        )}

        <ListingReviewNotice review={review} />
        <StoredFieldsNotice
          listing={product}
          onApplied={showRestoredFields}
        />

        {successMessage && (
          <div className="flex items-center gap-2 border-b border-emerald-200 bg-emerald-50 px-6 py-3 text-xs font-semibold text-emerald-800 md:px-8">
            <CheckCircle2 className="size-4 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Section 1: General Info */}
        <div className={dashboardFormSection}>
          <div>
            <h2 className={dashboardFormSectionTitle}>General Information</h2>
            <p className={dashboardFormSectionSubtitle}>
              Core metadata for directory search cards and display feeds.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name" className="text-xs font-semibold">
                Product Name <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Product name"
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="tagline" className="text-xs font-semibold">
                Tagline <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="tagline"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="One sentence describing the product"
                className="h-9 text-xs"
                required
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="description" className="text-xs font-semibold">
              Full Description <span className="text-rose-500">*</span>
            </Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detailed description of your product..."
              className="min-h-24 text-xs leading-relaxed"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="category" className="text-xs font-semibold">
                Category
              </Label>
              <Select value={category} onValueChange={(val) => setCategory(val || "")}>
                <SelectTrigger id="category" className="h-9 text-xs">
                  <SelectValue placeholder="Select a canonical category" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {OFFICIAL_CATEGORIES.map((cat) => (
                    <SelectItem key={cat.slug} value={cat.name} className="text-xs">
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="tags" className="text-xs font-semibold">
                Tags (comma separated)
              </Label>
              <Input
                id="tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="e.g. nextjs, typescript, ai"
                className="h-9 text-xs"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pricing" className="text-xs font-semibold">
                Pricing Model
              </Label>
              <Select
                value={pricing}
                onValueChange={(val) => setPricing(val as Pricing)}
              >
                <SelectTrigger id="pricing" className="h-9 text-xs">
                  <SelectValue placeholder="Select pricing model" />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(PRICING).map((model) => (
                    <SelectItem key={model} value={model} className="text-xs">
                      {model}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Section 2: Links & Media */}
        <div className={dashboardFormSection}>
          <div>
            <h2 className={dashboardFormSectionTitle}>Links & Media</h2>
            <p className={dashboardFormSectionSubtitle}>
              Website URL and social links used for outbound traffic tracking.
            </p>
          </div>

          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="websiteUrl" className="text-xs font-semibold">
                Website URL <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="websiteUrl"
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://example.com"
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">
                Product Logo (1:1 Square)
              </Label>
              <LogoUploader
                value={logoUrl}
                fallbackFaviconUrl={getFaviconUrl(websiteUrl)}
                onChange={(url) => setLogoUrl(url)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-semibold">
                Product Screenshots (Max {isFree ? 1 : 3})
              </Label>
              <ScreenshotsUploader
                value={images}
                maxCount={isFree ? 1 : 3}
                onChange={(newImages) => setImages(newImages)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="githubUrl" className="text-xs font-semibold">
                GitHub Repository
              </Label>
              <Input
                id="githubUrl"
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="h-9 text-xs"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="twitterUrl" className="text-xs font-semibold">
                Twitter / X
              </Label>
              <Input
                id="twitterUrl"
                type="url"
                value={twitterUrl}
                onChange={(e) => setTwitterUrl(e.target.value)}
                placeholder="https://x.com/..."
                className="h-9 text-xs"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="discordUrl" className="text-xs font-semibold">
                Discord Community
              </Label>
              <Input
                id="discordUrl"
                type="url"
                value={discordUrl}
                onChange={(e) => setDiscordUrl(e.target.value)}
                placeholder="https://discord.gg/..."
                className="h-9 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Deep Dive */}
        <div className={dashboardFormSection}>
          <div>
            <h2 className={dashboardFormSectionTitle}>Deep Dive Showcase</h2>
            <p className={dashboardFormSectionSubtitle}>
              Provide detailed technical architectural clarity for developer
              users.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="problem" className="text-xs font-semibold">
                Problem Statement
              </Label>
              <Textarea
                id="problem"
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                placeholder="What critical challenge does this application solve?"
                className="min-h-20 text-xs"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="solution" className="text-xs font-semibold">
                Solution & Architecture
              </Label>
              <Textarea
                id="solution"
                value={solution}
                onChange={(e) => setSolution(e.target.value)}
                placeholder="How was this built and how does it deliver value?"
                className="min-h-20 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="uniqueValue" className="text-xs font-semibold">
              Unique Value Proposition
            </Label>
            <Input
              id="uniqueValue"
              value={uniqueValue}
              onChange={(e) => setUniqueValue(e.target.value)}
              placeholder="What makes your product distinct from alternatives?"
              className="h-9 text-xs"
            />
          </div>
        </div>

        {/* Section 4: FAQs */}
        <div className={dashboardFormSection}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className={dashboardFormSectionTitle}>
                Frequently Asked Questions
              </h2>
              <p className={dashboardFormSectionSubtitle}>
                Add FAQs to directly address questions from builders and
                customers.
              </p>
            </div>
            {!isFree && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={addFaq}
                className="h-8 gap-1 text-xs"
              >
                <Plus className="size-3.5" />
                <span>Add FAQ</span>
              </Button>
            )}
          </div>

          {isFree ? (
            <div className="flex flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-amber-300 bg-amber-50/50 p-6 text-center">
              <p className="text-xs font-semibold text-amber-900">
                Interactive FAQs are exclusive to Premium (Premium) and Premium+ tiers.
              </p>
              <Button
                type="button"
                size="sm"
                onClick={() => setIsUpgradeOpen(true)}
                className="h-8 bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white shadow-xs cursor-pointer"
              >
                Upgrade to Premium ($15)
              </Button>
            </div>
          ) : faqs.length === 0 ? (
            <p className="text-xs text-slate-400 italic">No FAQs added yet.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {faqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="flex flex-col gap-2 rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Input
                      value={faq.question}
                      onChange={(e) =>
                        updateFaq(idx, "question", e.target.value)
                      }
                      placeholder="Question"
                      className="h-8 bg-white text-xs font-semibold"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeFaq(idx)}
                      className="size-8 h-8 p-0 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                  <Textarea
                    value={faq.answer}
                    onChange={(e) => updateFaq(idx, "answer", e.target.value)}
                    placeholder="Answer..."
                    className="min-h-16 bg-white text-xs"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Save Bar */}
        <div className="flex items-center justify-end gap-3 border-b border-dashed border-border bg-white px-6 py-4 md:px-8">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-xs"
            render={<Link href={ROUTES.DASHBOARD_PRODUCTS} />}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={updateMutation.isPending}
            className="gap-1.5 bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800"
          >
            {updateMutation.isPending ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="size-3.5" />
                <span>{saveLabel}</span>
              </>
            )}
          </Button>
        </div>
      {isUpgradeOpen && (
        <UpgradeTierDialog
          isOpen={isUpgradeOpen}
          onOpenChange={setIsUpgradeOpen}
          item={{
            id: product.id,
            name: product.name,
            tier: product.tier,
            status: product.status,
            launchYear: product.launchYear,
            launchWeek: product.launchWeek,
            itemType: "product",
          }}
        />
      )}
      </form>
    </div>
  )
}
