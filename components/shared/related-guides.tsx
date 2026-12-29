import { LinkRows } from "@/components/shared/link-rows"
import { PageSection } from "@/components/shared/page-section"
import { LAUNCH_RESOURCE_LINKS } from "@/constants/internal-links"

export const RelatedGuides = ({ currentPath }: { currentPath: string }) => (
  <PageSection
    id="related-resources"
    title="More launch guides"
    description="Guides and comparisons that help you decide where and how to launch."
    flush
  >
    <LinkRows
      links={LAUNCH_RESOURCE_LINKS.filter(({ href }) => href !== currentPath)}
    />
  </PageSection>
)
