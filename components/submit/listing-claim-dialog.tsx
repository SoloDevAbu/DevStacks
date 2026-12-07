"use client"

import { useState } from "react"
import Link from "next/link"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "@/components/ui/toast"
import { TurnstileWidget } from "@/components/submit/turnstile-widget"
import { useSubmitListingClaim } from "@/hooks/submit/use-submit-listing-claim"
import type { ActiveListingMatch } from "@/db/queries/listings/check-url"
import {
  CLAIM_REASON,
  CLAIM_REASON_LABEL,
  CLAIM_REASONS,
  type ClaimReason,
} from "@/constants/claims"
import { ROUTES } from "@/constants/routes"
import {
  claimConflictBox,
  claimDialogContent,
  monoLabel,
  mutedText,
} from "@/utils/styles"

interface ListingClaimDialogProps {
  isOpen: boolean
  onClose: () => void
  listing: ActiveListingMatch | null
  isAuthenticated: boolean
  userEmail?: string | null
  onRequestSignIn: () => void
}

const ListingClaimDialogInner = ({
  onClose,
  listing,
  isAuthenticated,
  userEmail,
  onRequestSignIn,
}: Omit<ListingClaimDialogProps, "isOpen"> & { listing: ActiveListingMatch }) => {
  const [showClaimForm, setShowClaimForm] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [reason, setReason] = useState<ClaimReason>(CLAIM_REASON.OWNERSHIP_CLAIM)
  const [reporterEmail, setReporterEmail] = useState(userEmail ?? "")
  const [proofDetails, setProofDetails] = useState("")
  const [turnstileToken, setTurnstileToken] = useState("")
  const [turnstileNonce, setTurnstileNonce] = useState(0)

  const submitClaim = useSubmitListingClaim()

  const trackLabel =
    listing.itemType === "product" ? "product" : "developer tool"
  const dashboardHref =
    listing.itemType === "product"
      ? ROUTES.DASHBOARD_PRODUCTS
      : ROUTES.DASHBOARD_TOOLS
  const publicHref =
    listing.status === "approved"
      ? listing.itemType === "product"
        ? ROUTES.PRODUCT(listing.slug)
        : ROUTES.TOOL(listing.slug)
      : null

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reporterEmail.trim()) {
      toast.error("Email required", "Please enter your email address.")
      return
    }
    if (proofDetails.trim().length < 15) {
      toast.error(
        "More details needed",
        "Please describe the issue or provide proof (at least 15 characters)."
      )
      return
    }

    if (
      !isAuthenticated &&
      Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()) &&
      !turnstileToken
    ) {
      toast.error(
        "Verification pending",
        "Please complete the human verification check and try again."
      )
      return
    }

    try {
      await submitClaim.mutateAsync({
        itemType: listing.itemType,
        itemId: listing.id,
        websiteUrl: listing.websiteUrl,
        reporterEmail: reporterEmail.trim(),
        reason,
        proofDetails: proofDetails.trim(),
        turnstileToken: !isAuthenticated ? turnstileToken : undefined,
      })
      setSubmitted(true)
      toast.success(
        "Report sent to admin",
        "Our team will review your request and follow up by email."
      )
    } catch (err) {
      toast.error(
        "Could not submit report",
        err instanceof Error ? err.message : "Please try again."
      )
    } finally {
      if (!isAuthenticated) {
        setTurnstileNonce((n) => n + 1)
      }
    }
  }

  // Case 1: Authenticated user already submitted this URL
  if (isAuthenticated && listing.isOwner) {
    return (
      <DialogContent className={claimDialogContent}>
        <DialogHeader className="text-left">
          <span className={monoLabel}>Duplicate URL</span>
          <DialogTitle className="text-lg font-bold text-slate-900">
            You have already submitted this
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-600">
            This website URL is already registered under your account. You
            cannot submit the same URL twice.
          </DialogDescription>
        </DialogHeader>

        <div className={claimConflictBox}>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-900">{listing.name}</span>
            <Badge variant="outline" className="text-[10px] uppercase">
              {listing.status}
            </Badge>
          </div>
          <span className={mutedText}>{listing.websiteUrl}</span>
        </div>

        <DialogFooter className="gap-2 sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
          {publicHref && (
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href={publicHref} />}
            >
              View listing →
            </Button>
          )}
          <Button
            nativeButton={false}
            render={<Link href={dashboardHref} />}
          >
            Manage in dashboard →
          </Button>
        </DialogFooter>
      </DialogContent>
    )
  }

  // Cases 2 & 3: Submitted by another maker (or visitor not yet signed in)
  return (
    <DialogContent className={claimDialogContent}>
      {submitted ? (
        <>
          <DialogHeader className="text-left">
            <span className={monoLabel}>Request received</span>
            <DialogTitle className="text-lg font-bold text-slate-900">
              Admin team notified
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Thank you. We received your report for {listing.websiteUrl} and
              will review it shortly.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" onClick={onClose}>
              Done
            </Button>
          </DialogFooter>
        </>
      ) : !showClaimForm ? (
        <>
          <DialogHeader className="text-left">
            <span className={monoLabel}>URL already listed</span>
            <DialogTitle className="text-lg font-bold text-slate-900">
              This website is already submitted
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              {listing.makerName
                ? `${listing.makerName} has already submitted this as their own ${trackLabel}.`
                : `Another maker has already submitted this as their own ${trackLabel}.`}
            </DialogDescription>
          </DialogHeader>

          <div className={claimConflictBox}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-900">
                {listing.name}
              </span>
              <Badge variant="outline" className="text-[10px] uppercase">
                {listing.itemType} · {listing.status}
              </Badge>
            </div>
            <span className={mutedText}>{listing.websiteUrl}</span>
            {listing.makerName && (
              <span className={mutedText}>
                Submitted by:{" "}
                <strong className="text-slate-900">{listing.makerName}</strong>
              </span>
            )}
          </div>

          {!isAuthenticated ? (
            <div className="border border-dashed border-amber-300 bg-amber-50/50 p-3 text-xs text-amber-950">
              If that&apos;s you, please sign in — you cannot submit the same
              URL again. If that&apos;s not you, ask our admin team to take
              action.
            </div>
          ) : (
            <p className="text-xs text-slate-600">
              You cannot submit a duplicate listing for this website. If this is
              a mistake or unauthorized submission, you can claim it and ask the
              admin to take action.
            </p>
          )}

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
            {publicHref && (
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link href={publicHref} />}
              >
                View listing →
              </Button>
            )}
            {!isAuthenticated && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  onClose()
                  onRequestSignIn()
                }}
              >
                Sign in with Google
              </Button>
            )}
            <Button type="button" onClick={() => setShowClaimForm(true)}>
              {isAuthenticated
                ? "Claim / Ask admin to take action"
                : "Ask admin to take action"}
            </Button>
          </DialogFooter>
        </>
      ) : (
        <form onSubmit={handleSubmitClaim} className="flex flex-col gap-4">
          <DialogHeader className="text-left">
            <span className={monoLabel}>Report or claim listing</span>
            <DialogTitle className="text-lg font-bold text-slate-900">
              Ask admin to take action
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Tell us what happened with {listing.websiteUrl}. Using an email on
              the website&apos;s domain helps us verify ownership faster.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-2">
            <Label htmlFor="claim-reason">What is the issue? *</Label>
            <Select
              value={reason}
              onValueChange={(val) => {
                if (val) setReason(val as ClaimReason)
              }}
            >
              <SelectTrigger id="claim-reason" className="w-full">
                <SelectValue>{CLAIM_REASON_LABEL[reason]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {CLAIM_REASONS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {CLAIM_REASON_LABEL[option]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="claim-email">Your email *</Label>
            <Input
              id="claim-email"
              type="email"
              required
              value={reporterEmail}
              onChange={(e) => setReporterEmail(e.target.value)}
              placeholder="founder@yourdomain.com"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="claim-details">
              Issue details &amp; verification *
            </Label>
            <Textarea
              id="claim-details"
              required
              minLength={15}
              maxLength={2000}
              rows={4}
              value={proofDetails}
              onChange={(e) => setProofDetails(e.target.value)}
              placeholder="Explain why this listing belongs to you or should be removed (e.g. matching domain email, official social account, or DNS note)."
            />
          </div>

          {!isAuthenticated && (
            <TurnstileWidget
              action="listing_claim"
              onToken={setTurnstileToken}
              resetNonce={turnstileNonce}
            />
          )}

          <DialogFooter className="gap-2 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              disabled={submitClaim.isPending}
              onClick={() => setShowClaimForm(false)}
            >
              Back
            </Button>
            <Button type="submit" disabled={submitClaim.isPending}>
              {submitClaim.isPending ? "Submitting..." : "Submit to admin"}
            </Button>
          </DialogFooter>
        </form>
      )}
    </DialogContent>
  )
}

export const ListingClaimDialog = ({
  isOpen,
  onClose,
  listing,
  isAuthenticated,
  userEmail,
  onRequestSignIn,
}: ListingClaimDialogProps) => {
  if (!listing) return null

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      {isOpen && (
        <ListingClaimDialogInner
          key={`${listing.id}-${isAuthenticated ? "auth" : "anon"}-${userEmail ?? ""}`}
          onClose={onClose}
          listing={listing}
          isAuthenticated={isAuthenticated}
          userEmail={userEmail}
          onRequestSignIn={onRequestSignIn}
        />
      )}
    </Dialog>
  )
}
