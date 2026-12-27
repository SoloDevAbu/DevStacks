import Link from "next/link"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"

interface ClearSearchLinkProps {
  href: string
}

export const ClearSearchLink = ({ href }: ClearSearchLinkProps) => (
  <Button
    variant="outline"
    size="sm"
    nativeButton={false}
    render={<Link href={href} />}
  >
    Clear search
    <X data-icon="inline-end" />
  </Button>
)
