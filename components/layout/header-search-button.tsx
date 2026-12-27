"use client"

import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useSearchCommand } from "@/hooks/shared/use-search-command"

// Phones have no room for the full search box, so the top bar shows this instead.
export const HeaderSearchButton = () => {
  const { openSearch } = useSearchCommand()

  return (
    <Button
      variant="ghost"
      size="icon-lg"
      onClick={openSearch}
      aria-label="Search tools and products"
    >
      <Search className="size-5" />
    </Button>
  )
}
