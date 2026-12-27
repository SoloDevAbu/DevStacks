"use client"

import { useState, useEffect, useCallback, useRef, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { trackSearch } from "@/lib/analytics/events"
import { Search, Wrench, Package, TrendingUp, CreditCard } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
} from "@/components/ui/command"
import { SearchResultItem } from "@/components/shared/search-result-item"
import { useSearchListings } from "@/hooks/search/use-search-listings"
import { useDebounce } from "@/hooks/shared/use-debounce"
import {
  SearchCommandContext,
  useSearchCommand,
} from "@/hooks/shared/use-search-command"
import { ROUTES } from "@/constants/routes"
import { navbarSearchButton, commandFooter } from "@/utils/styles"
import { cn } from "@/lib/utils"
import { buildPageHref } from "@/utils/pagination"

export { useSearchCommand }

export const SearchCommandProvider = ({
  children,
}: {
  children: ReactNode
}) => {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState("")

  const openSearch = useCallback(() => setIsOpen(true), [])
  const closeSearch = useCallback(() => {
    setIsOpen(false)
    setSearch("")
  }, [])

  const debouncedSearch = useDebounce(search.trim(), 200)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isTargetInput = (e.target as HTMLElement)?.matches(
        "input, textarea, [contenteditable]"
      )
      if (
        (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) ||
        (e.key === "/" && !isTargetInput)
      ) {
        e.preventDefault()
        setIsOpen((prev) => !prev)
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [])

  const hasQuery = debouncedSearch.length > 0

  const { data: results, isLoading } = useSearchListings(debouncedSearch)
  const tools = results?.tools ?? []
  const products = results?.products ?? []

  const lastTrackedQueryRef = useRef("")

  useEffect(() => {
    const query = debouncedSearch.trim()
    if (query.length >= 3 && query !== lastTrackedQueryRef.current) {
      lastTrackedQueryRef.current = query
      trackSearch(query)
    }
  }, [debouncedSearch])

  const handleSelect = (url: string) => {
    const currentQuery = search.trim()
    if (currentQuery && currentQuery !== lastTrackedQueryRef.current) {
      lastTrackedQueryRef.current = currentQuery
      trackSearch(currentQuery)
    }
    closeSearch()
    router.push(url)
  }

  // The group holding the closest match comes first, so an exact name is always at the top.
  const resultGroups = [
    {
      heading: "Tools",
      listings: tools,
      icon: Wrench,
      allHref: ROUTES.TOOLS,
    },
    {
      heading: "Products",
      listings: products,
      icon: Package,
      allHref: ROUTES.PRODUCTS,
    },
  ]
    .filter(({ listings }) => listings.length > 0)
    .sort((a, b) => a.listings[0].matchRank - b.listings[0].matchRank)

  const hasResults = resultGroups.length > 0

  return (
    <SearchCommandContext.Provider
      value={{
        isOpen,
        openSearch,
        closeSearch,
        setIsOpen,
      }}
    >
      {children}

      <CommandDialog
        open={isOpen}
        onOpenChange={(openState) => {
          setIsOpen(openState)
          if (!openState) setSearch("")
        }}
        title="Search"
        description="Search developer tools, products, and categories"
      >
        <Command shouldFilter={false} className="rounded-none">
          <CommandInput
            placeholder="Search tools, APIs, products..."
            value={search}
            onValueChange={setSearch}
          />
          <CommandList className="max-h-80 overflow-y-auto p-1">
            {isLoading ? (
              <div className="flex items-center justify-center p-6 text-xs text-muted-foreground">
                <Spinner className="mr-2 size-4 text-slate-400" />
                Searching tools and products...
              </div>
            ) : hasQuery && !hasResults ? (
              <CommandEmpty>
                No tools or products found matching &ldquo;{debouncedSearch}
                &rdquo;.
              </CommandEmpty>
            ) : null}

            {hasResults && (
              <>
                {resultGroups.map(({ heading, listings }) => (
                  <CommandGroup key={heading} heading={heading}>
                    {listings.map((listing) => (
                      <SearchResultItem
                        key={listing.id}
                        listing={listing}
                        onSelect={handleSelect}
                      />
                    ))}
                  </CommandGroup>
                ))}

                <CommandSeparator />

                <CommandGroup heading="Search Directory">
                  {resultGroups.map(({ heading, icon: Icon, allHref }) => (
                    <CommandItem
                      key={heading}
                      value={`search-all-${heading}`}
                      onSelect={() =>
                        handleSelect(
                          buildPageHref(allHref, 1, { q: debouncedSearch })
                        )
                      }
                      className="flex cursor-pointer items-center gap-2 px-2.5 py-2"
                    >
                      <Icon className="size-3.5 text-slate-500" />
                      <span>
                        View all {heading.toLowerCase()} matching &ldquo;
                        {debouncedSearch}&rdquo;
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}

            {!hasQuery && (
              <CommandGroup heading="Quick Navigation">
                <CommandItem
                  value="quick-nav-tools"
                  onSelect={() => handleSelect(ROUTES.TOOLS)}
                  className="flex cursor-pointer items-center gap-2.5 px-2.5 py-2"
                >
                  <Wrench className="size-4 text-blue-500" />
                  <div className="flex flex-col">
                    <span className="font-medium text-slate-900">
                      Developer Tools
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Browse developer tools, APIs & SDKs
                    </span>
                  </div>
                </CommandItem>
                <CommandItem
                  value="quick-nav-products"
                  onSelect={() => handleSelect(ROUTES.PRODUCTS)}
                  className="flex cursor-pointer items-center gap-2.5 px-2.5 py-2"
                >
                  <Package className="size-4 text-indigo-500" />
                  <div className="flex flex-col">
                    <span className="font-medium text-slate-900">
                      Products & Launches
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Explore newly launched projects & software
                    </span>
                  </div>
                </CommandItem>
                <CommandItem
                  value="quick-nav-trending"
                  onSelect={() => handleSelect(ROUTES.TRENDING)}
                  className="flex cursor-pointer items-center gap-2.5 px-2.5 py-2"
                >
                  <TrendingUp className="size-4 text-emerald-500" />
                  <div className="flex flex-col">
                    <span className="font-medium text-slate-900">Trending</span>
                    <span className="text-[11px] text-muted-foreground">
                      Top upvoted tools & products today
                    </span>
                  </div>
                </CommandItem>
                <CommandItem
                  value="quick-nav-pricing"
                  onSelect={() => handleSelect(ROUTES.PRICING)}
                  className="flex cursor-pointer items-center gap-2.5 px-2.5 py-2"
                >
                  <CreditCard className="size-4 text-amber-500" />
                  <div className="flex flex-col">
                    <span className="font-medium text-slate-900">
                      Pricing & Premium
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Upgrade tiers, get verified & boost visibility
                    </span>
                  </div>
                </CommandItem>
              </CommandGroup>
            )}
          </CommandList>

          <div className={commandFooter}>
            <div className="flex items-center gap-3.5">
              <span className="inline-flex items-center gap-1.5">
                <KbdGroup>
                  <Kbd className="h-4.5 min-w-4.5 border border-border/70 bg-white px-1 text-[10px] font-medium text-slate-600 shadow-2xs">
                    ↑
                  </Kbd>
                  <Kbd className="h-4.5 min-w-4.5 border border-border/70 bg-white px-1 text-[10px] font-medium text-slate-600 shadow-2xs">
                    ↓
                  </Kbd>
                </KbdGroup>
                <span className="text-slate-500">Navigation</span>
              </span>

              <span className="inline-flex items-center gap-1.5">
                <Kbd className="h-4.5 min-w-4.5 border border-border/70 bg-white px-1.5 text-[10px] font-medium text-slate-600 shadow-2xs">
                  ↵
                </Kbd>
                <span className="text-slate-500">Select</span>
              </span>
            </div>

            <span className="inline-flex items-center gap-1.5">
              <Kbd className="h-4.5 min-w-4.5 border border-border/70 bg-white px-1.5 text-[10px] font-medium text-slate-600 shadow-2xs">
                Esc
              </Kbd>
              <span className="text-slate-500">to close</span>
            </span>
          </div>
        </Command>
      </CommandDialog>
    </SearchCommandContext.Provider>
  )
}

export interface GlobalSearchCommandProps {
  className?: string
}

export const GlobalSearchCommand = ({
  className,
}: GlobalSearchCommandProps) => {
  const { openSearch } = useSearchCommand()
  const [isMac, setIsMac] = useState(false)

  useEffect(() => {
    if (typeof window !== "undefined") {
      const isPlatformMac =
        navigator.platform?.toUpperCase().indexOf("MAC") >= 0 ||
        navigator.userAgent?.toUpperCase().indexOf("MAC") >= 0
      setIsMac(isPlatformMac)
    }
  }, [])

  return (
    <button
      type="button"
      onClick={openSearch}
      className={cn(navbarSearchButton, className)}
      aria-label="Search tools, products, APIs"
    >
      <div className="flex items-center gap-2 truncate">
        <Search className="size-3.5 shrink-0 text-slate-400 transition-colors group-hover:text-slate-600" />
        <span className="truncate text-slate-400 transition-colors group-hover:text-slate-600">
          Search tools, APIs, products...
        </span>
      </div>
      <Kbd className="shrink-0 border border-slate-200 bg-white px-1 font-mono text-[10px] text-slate-400 shadow-2xs">
        {isMac ? "⌘K" : "Ctrl+K"}
      </Kbd>
    </button>
  )
}
