import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ctaButton } from "@/utils/styles"

interface CtaLink {
  label: string
  href: string
}

export const CtaLinks = ({
  primary,
  secondary,
}: {
  primary: CtaLink
  secondary?: CtaLink
}) => (
  <div className="flex flex-wrap items-center gap-2.5">
    <Button
      className={ctaButton}
      nativeButton={false}
      render={<Link href={primary.href} />}
    >
      {primary.label}
    </Button>
    {secondary && (
      <Button
        variant="outline"
        className={ctaButton}
        nativeButton={false}
        render={<Link href={secondary.href} />}
      >
        {secondary.label}
      </Button>
    )}
  </div>
)
