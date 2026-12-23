import { Calendar } from "lucide-react"
import type { BlogPreviewState } from "@/lib/blog/preview-state"
import { previewBanner } from "@/utils/blog/styles"

export const BlogPreviewBanner = ({
  state,
  launchDate,
}: {
  state: BlogPreviewState
  launchDate?: Date | null
}) => {
  const isInReview = state === "review"
  const isUpcoming = Boolean(launchDate && launchDate > new Date())
  const formattedDate = launchDate
    ? new Date(launchDate).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "its official launch date"

  return (
    <div className={previewBanner}>
      <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
        <Calendar className="size-4 shrink-0 text-amber-600" />
        <span>
          <strong>Private preview:</strong>{" "}
          {isInReview ? (
            <>
              this launch story is in review. Visitors can&apos;t see it until our team
              publishes it
              {isUpcoming && (
                <>
                  , and never before <strong>{formattedDate}</strong>
                </>
              )}
              .
            </>
          ) : (
            <>
              this launch story is scheduled. Visitors can see it from{" "}
              <strong>{formattedDate}</strong>.
            </>
          )}
        </span>
      </div>
      <span className="shrink-0 whitespace-nowrap rounded-md bg-amber-200/70 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-800">
        {isInReview ? "In review" : "Scheduled"}
      </span>
    </div>
  )
}

