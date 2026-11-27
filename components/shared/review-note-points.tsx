import { cn } from "@/lib/utils"
import { parseReviewNote } from "@/utils/review-note"
import { reviewNotePointItem, reviewNotePointList } from "@/utils/styles"

export const ReviewNotePoints = ({
  note,
  className,
}: {
  note: string | null | undefined
  className?: string
}) => {
  const points = parseReviewNote(note)
  if (points.length === 0) return null

  return (
    <ul className={cn(reviewNotePointList, className)}>
      {points.map((point, index) => (
        <li key={`${index}-${point}`} className={reviewNotePointItem}>
          {point}
        </li>
      ))}
    </ul>
  )
}
