import { REVIEW_NOTE_POINT_PREFIX } from "@/constants/moderation"

export const formatReviewPoints = (points: string[]) =>
  points.map((point) => `${REVIEW_NOTE_POINT_PREFIX}${point.trim()}`).join("\n")

// Notes written before reasons became points are free text; they come back as a single point.
export const parseReviewNote = (note: string | null | undefined) => {
  const trimmed = note?.trim()
  if (!trimmed) return []
  const lines = trimmed.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  const marker = REVIEW_NOTE_POINT_PREFIX.trim()
  if (!lines.every((line) => line.startsWith(marker))) return [trimmed]
  return lines.map((line) => line.slice(marker.length).trim()).filter(Boolean)
}
