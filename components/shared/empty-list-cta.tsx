import { CtaLinks } from "@/components/shared/cta-links"
import { emptyListCta, mutedText, pageRowTitle } from "@/utils/styles"

interface EmptyListCtaProps {
  title: string
  description: string
  action: { label: string; href: string }
}

export const EmptyListCta = ({
  title,
  description,
  action,
}: EmptyListCtaProps) => (
  <div className={emptyListCta}>
    <h2 className={pageRowTitle}>{title}</h2>
    <p className={mutedText}>{description}</p>
    <CtaLinks primary={action} />
  </div>
)
