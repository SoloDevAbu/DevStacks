import Link from "next/link"
import { Button } from "@/components/ui/button"

interface CtaLink {
  label: string
  href: string
}

export const CtaLinks = ({
  primary,
  secondary,
}: {
  primary: CtaLink
  secondary: CtaLink
}) => (
  <div className="flex flex-wrap items-center gap-2.5">
    <Button nativeButton={false} render={<Link href={primary.href} />}>
      {primary.label}
    </Button>
    <Button
      variant="outline"
      nativeButton={false}
      render={<Link href={secondary.href} />}
    >
      {secondary.label}
    </Button>
  </div>
)
