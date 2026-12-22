import type { Blog } from "@/db/schema"
import { isBlogLive } from "@/lib/catalog/visibility"

export type BlogPreviewState = "review" | "scheduled"

// Null for a public story. A draft stays in review even after its launch date has passed.
export const getBlogPreviewState = (
  blog: Pick<Blog, "status" | "publishedAt" | "content">,
  now: Date = new Date()
): BlogPreviewState | null => {
  if (isBlogLive(blog, now)) return null
  return blog.status === "scheduled" ? "scheduled" : "review"
}
