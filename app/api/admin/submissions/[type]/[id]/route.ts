import { NextResponse, after } from "next/server"
import { withAdmin } from "@/lib/auth/with-admin"
import { updateSubmissionStatus } from "@/db/queries/admin/submissions"
import { DuplicateListingUrlError } from "@/db/queries/listings/check-url"
import { recordAdminAction } from "@/db/queries/admin/audit"
import { findSoonerOffer } from "@/db/queries/launches/sooner-offers"
import { getUserContact } from "@/db/queries/users/get-profile"
import { revalidateCatalog } from "@/lib/cache/revalidate"
import { getStoryAddress } from "@/db/queries/blogs/story-state"
import { isSeededListing } from "@/lib/catalog/seeded"
import { hasLaunched, isApprovedListing } from "@/lib/catalog/visibility"
import { submitToIndexNow } from "@/lib/seo/indexnow"
import { sendModerationEmail } from "@/lib/email/moderation"
import { listingItemTypeSchema, submissionReviewSchema } from "@/lib/validation/admin"
import { getListingPath } from "@/utils/urls"
import { ROUTES } from "@/constants/routes"
import { ADMIN_AUDIT_ACTION } from "@/constants/admin"
import { LISTING_URL_CONFLICT_CODE } from "@/constants/claims"
import { MODERATION_EMAIL_KIND } from "@/constants/email"
import { SUBMISSION_STATUS } from "@/constants/moderation"
import { isPaidTier } from "@/constants/plans"

const AUDIT_ACTION_BY_STATUS = {
  [SUBMISSION_STATUS.APPROVED]: ADMIN_AUDIT_ACTION.SUBMISSION_APPROVED,
  [SUBMISSION_STATUS.REJECTED]: ADMIN_AUDIT_ACTION.SUBMISSION_REJECTED,
  [SUBMISSION_STATUS.PENDING]: ADMIN_AUDIT_ACTION.SUBMISSION_RESET,
} as const

const EMAIL_KIND_BY_STATUS = {
  [SUBMISSION_STATUS.APPROVED]: MODERATION_EMAIL_KIND.SUBMISSION_APPROVED,
  [SUBMISSION_STATUS.REJECTED]: MODERATION_EMAIL_KIND.SUBMISSION_REJECTED,
} as const

export const PATCH = withAdmin<{ type: string; id: string }>(
  async (req, { params, admin }) => {
    const { type, id } = await params
    const itemType = listingItemTypeSchema.safeParse(type)
    if (!itemType.success) {
      return NextResponse.json({ error: "Invalid item type." }, { status: 400 })
    }

    const parsed = submissionReviewSchema.safeParse(await req.json().catch(() => null))
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid payload." },
        { status: 400 }
      )
    }
    const { status, reviewNote } = parsed.data

    let item
    try {
      item = await updateSubmissionStatus({
        itemType: itemType.data,
        id,
        status,
        reviewNote,
        reviewerId: admin.id,
      })
    } catch (err) {
      if (err instanceof DuplicateListingUrlError) {
        return NextResponse.json(
          {
            error: err.message,
            code: LISTING_URL_CONFLICT_CODE,
            existingListing: err.existingListing,
          },
          { status: 409 }
        )
      }
      throw err
    }

    await recordAdminAction({
      adminId: admin.id,
      action: AUDIT_ACTION_BY_STATUS[status],
      targetType: itemType.data,
      targetId: id,
      metadata: { name: item.name, slug: item.slug, reviewNote: reviewNote ?? null },
    })

    const [maker, story] = await Promise.all([
      item.submitterId ? getUserContact(item.submitterId) : null,
      getStoryAddress({ itemType: itemType.data, itemId: id }),
    ])
    // The story page follows its listing: a rejection hides it and an approval brings it back.
    revalidateCatalog({
      [itemType.data === "tool" ? "toolSlug" : "productSlug"]: item.slug,
      blogSlug: story?.slug,
      makerUsername: maker?.username ?? undefined,
    })

    after(async () => {
      if (isApprovedListing(item)) {
        await submitToIndexNow([
          ...(hasLaunched(item) ? [] : [ROUTES.UPCOMING]),
          getListingPath({ itemKind: itemType.data, slug: item.slug }),
          ...(story?.isLive && hasLaunched(item) ? [ROUTES.BLOG_POST(story.slug)] : []),
        ])
      }
      if (maker?.email && status !== SUBMISSION_STATUS.PENDING) {
        await sendModerationEmail({
          to: maker.email,
          kind: EMAIL_KIND_BY_STATUS[status],
          eventId: `${item.id}/${item.reviewedAt?.getTime() ?? Date.now()}`,
          listing: {
            itemType: itemType.data,
            name: item.name,
            slug: item.slug,
            launchYear: item.launchYear,
            launchWeek: item.launchWeek,
          },
          reviewNote,
          soonerWeek: await findSoonerOffer(item),
        })
      }
    })

    return NextResponse.json({
      success: true,
      data: { id: item.id, status: item.status },
      // Writing the story takes up to 90 seconds, and Next.js refreshes caches and sends the email
      // only once this response is out. The admin page asks for the story in a second request.
      needsStory:
        isApprovedListing(item) && isPaidTier(item.tier) && !isSeededListing(item),
    })
  }
)
