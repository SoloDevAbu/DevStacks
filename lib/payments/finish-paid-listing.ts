import { revalidatePath } from "next/cache"
import { after } from "next/server"
import type { SettledListing } from "@/db/queries/payments/settle-listing"
import { getUserContact } from "@/db/queries/users/get-user-contact"
import { generateAndSaveLaunchBlog } from "@/lib/ai/launch-blog-service"
import { revalidateCatalog, revalidateUpcoming } from "@/lib/cache/revalidate"
import { hasLaunched } from "@/lib/catalog/visibility"
import {
  sendPaidLaunchConfirmedEmail,
  sendSubmissionReceivedEmail,
} from "@/lib/email/submission"
import type { LaunchItemType } from "@/constants/launches"
import { SUBMISSION_STATUS } from "@/constants/moderation"
import { ROUTES } from "@/constants/routes"

// Everything after the payment is committed goes through here. A thrown error would make Dodo
// retry an event that is already settled, so the retry could not repair it anyway.
export const runAfterCommit = async (label: string, step: () => unknown) => {
  try {
    await step()
  } catch (error) {
    console.error(`[Paid listing] ${label} failed:`, error)
  }
}

// A paid launch is created as a free listing before checkout, so its "we got your submission"
// email waits for the payment to land. A listing that is approved but not live yet may have moved to
// another week, so its maker is told the plan and date. Upgrades of live listings send nothing.
const confirmPaidSubmission = async (
  userId: string | null,
  itemType: LaunchItemType,
  listing: SettledListing
) => {
  const isPending = listing.status === SUBMISSION_STATUS.PENDING
  const isScheduled =
    listing.status === SUBMISSION_STATUS.APPROVED && !hasLaunched(listing)
  if (!userId || !(isPending || isScheduled)) return
  const contact = await getUserContact(userId)
  if (!contact?.email) return
  const email = { to: contact.email, listing: { ...listing, itemType } }
  await (isPending
    ? sendSubmissionReceivedEmail(email)
    : sendPaidLaunchConfirmedEmail(email))
}

export const refreshListingCaches = (
  itemType: LaunchItemType,
  slug: string,
  blogSlug?: string
) => {
  revalidateCatalog({
    ...(itemType === "tool" ? { toolSlug: slug } : { productSlug: slug }),
    blogSlug,
  })
  revalidateUpcoming()
  // Paid listings are placed first on category pages, which nothing else refreshes for a day.
  revalidatePath(
    itemType === "tool"
      ? ROUTES.TOOL_CATEGORY_PATTERN
      : ROUTES.PRODUCT_CATEGORY_PATTERN,
    "page"
  )
}

// The early refresh can re-cache pages while the profile is still being written, so a finished
// profile needs its own.
const writeLaunchProfile = async (
  itemType: LaunchItemType,
  { id, slug }: SettledListing
) => {
  const result = await generateAndSaveLaunchBlog({ itemType, itemId: id })
  if (result.success) refreshListingCaches(itemType, slug, result.blog?.slug)
}

// Dodo abandons a delivery after 30 seconds and Cloudflare allows about 30 seconds of work after
// the response, so answering first gives the single AI call its full budget. A post that is cut
// off keeps its placeholder, stays private and can be regenerated from the admin panel.
export const finishPaidListing = async (
  userId: string | null,
  itemType: LaunchItemType,
  listing: SettledListing,
  blogSlug?: string
) => {
  await runAfterCommit("Cache refresh", () =>
    refreshListingCaches(itemType, listing.slug, blogSlug)
  )
  await runAfterCommit("Scheduling follow-up work", () =>
    after(() =>
      Promise.all([
        runAfterCommit("Confirmation email", () =>
          confirmPaidSubmission(userId, itemType, listing)
        ),
        // Pending listings get their launch profile when an admin approves them.
        listing.status === SUBMISSION_STATUS.APPROVED &&
          runAfterCommit("Launch profile", () =>
            writeLaunchProfile(itemType, listing)
          ),
      ])
    )
  )
}
