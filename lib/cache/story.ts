import { revalidatePath } from "next/cache"
import { ROUTES } from "@/constants/routes"
import type { LaunchItemType } from "@/constants/launches"
import { revalidateCatalog } from "@/lib/cache/revalidate"

// A story appears on its own page, its Markdown copy, its listing's page and the hub pages.
export const revalidateStory = ({
  itemType,
  listingSlug,
  blogSlug,
}: {
  itemType: LaunchItemType
  listingSlug?: string
  blogSlug?: string
}) => {
  revalidateCatalog({
    [itemType === "tool" ? "toolSlug" : "productSlug"]: listingSlug,
    blogSlug,
  })
  if (blogSlug) revalidatePath(`/api/md${ROUTES.BLOG_POST(blogSlug)}`)
}
