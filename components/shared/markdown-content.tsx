import { renderMarkdown, type OwnLinks } from "@/utils/markdown"
import { markdownArticle } from "@/utils/styles"

interface MarkdownContentProps {
  markdown: string
  // Depth of the page's own heading above the content; markdown `#` renders one level below it.
  headingOffset?: number
  // Links that belong to the page's subject. Every other external link is nofollow.
  ownLinks?: OwnLinks
}

export const MarkdownContent = ({
  markdown,
  headingOffset,
  ownLinks,
}: MarkdownContentProps) => (
  <article
    className={markdownArticle}
    dangerouslySetInnerHTML={{
      __html: renderMarkdown(markdown, { headingOffset, ownLinks }),
    }}
  />
)
