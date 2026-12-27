"use client"

import { useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Sparkles } from "lucide-react"
import { ToolList } from "@/components/shared/tool-list"
import type { DbTool } from "@/types/entities"
import { useInfiniteTools } from "@/hooks/tools/use-tools"
import { ClearSearchLink } from "@/components/shared/clear-search-link"
import { UpcomingMatches } from "@/components/shared/upcoming-matches"
import type { SearchListing } from "@/db/queries/search/listings"
import { LoadMoreButton } from "@/components/shared/load-more-button"
import { buildPageHref } from "@/utils/pagination"
import {
  ToolsFilterBar,
  type SortOption,
} from "@/components/tools/tools-filter-bar"
import { useScrollRestoration } from "@/hooks/shared/use-scroll-restoration"
import { directoryTelemetryBar } from "@/utils/styles"
import { ROUTES } from "@/constants/routes"

interface ToolsDirectoryContentProps {
  initialCategory?: string
  initialQuery?: string
  initialPricing?: string
  initialSortBy?: SortOption
  initialPage?: number
  totalPages?: number
  initialTools?: DbTool[]
  upcomingMatches?: SearchListing[]
  totalCount?: number
  totalBuilds?: number
}

export const ToolsDirectoryContent = ({
  initialCategory,
  initialQuery,
  initialPricing = "all",
  initialSortBy = "upvotes",
  initialPage = 1,
  totalPages,
  initialTools = [],
  upcomingMatches = [],
  totalCount,
  totalBuilds,
}: ToolsDirectoryContentProps) => {
  const router = useRouter()
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(
    initialCategory
  )
  const [selectedPricing, setSelectedPricing] = useState<string>(initialPricing)
  const [sortBy, setSortBy] = useState<SortOption>(initialSortBy)

  const updateUrl = useCallback(
    (newCat?: string, newPricing?: string, newSort?: SortOption) => {
      const params = new URLSearchParams()
      const cat = newCat !== undefined ? newCat : selectedCategory
      const prc = newPricing !== undefined ? newPricing : selectedPricing
      const srt = newSort !== undefined ? newSort : sortBy

      if (cat && cat.toLowerCase() !== "all") params.set("category", cat)
      if (prc && prc.toLowerCase() !== "all") params.set("pricing", prc)
      if (srt && srt !== "upvotes") params.set("sortBy", srt)
      if (initialQuery) params.set("q", initialQuery)

      const qs = params.toString()
      router.push(qs ? `${ROUTES.TOOLS}?${qs}` : ROUTES.TOOLS, {
        scroll: false,
      })
    },
    [router, selectedCategory, selectedPricing, sortBy, initialQuery]
  )

  const handleCategoryChange = (catName: string | null) => {
    const val = catName && catName.toLowerCase() !== "all" ? catName : undefined
    setSelectedCategory(val)
    updateUrl(val, selectedPricing, sortBy)
  }

  const handlePricingChange = (pricing: string) => {
    setSelectedPricing(pricing)
    updateUrl(selectedCategory, pricing, sortBy)
  }

  const handleSortChange = (sort: SortOption) => {
    setSortBy(sort)
    updateUrl(selectedCategory, selectedPricing, sort)
  }

  const isInitialParams =
    selectedCategory === initialCategory &&
    selectedPricing === initialPricing &&
    sortBy === initialSortBy

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteTools({
      category: selectedCategory,
      q: initialQuery,
      pricing: selectedPricing === "all" ? undefined : selectedPricing,
      sortBy,
      limit: 20,
      initialPage,
      totalPages,
      initialData: isInitialParams ? initialTools : undefined,
    })

  const displayedTools =
    data?.pages.flatMap((page) => page) ?? (isInitialParams ? initialTools : [])

  const filterKey = `${selectedCategory ?? "all"}-${selectedPricing}-${sortBy}-${initialQuery ?? ""}`

  useScrollRestoration({
    key: "bmnl_tools_scroll",
    filterKey,
    hasData: displayedTools.length > 0,
  })

  const currentCount = displayedTools.length
  const total = hasNextPage ? (totalCount ?? currentCount) : currentCount

  const currentPageParam =
    data?.pageParams && data.pageParams.length > 0
      ? (data.pageParams[data.pageParams.length - 1] as number)
      : initialPage

  const nextPage = currentPageParam + 1

  const nextPageHref = buildPageHref(ROUTES.TOOLS, nextPage, {
    category: selectedCategory,
    pricing: selectedPricing,
    sortBy: sortBy !== "upvotes" ? sortBy : undefined,
    q: initialQuery,
  })

  const clearSearchHref = buildPageHref(ROUTES.TOOLS, 1, {
    category: selectedCategory,
    pricing: selectedPricing,
    sortBy: sortBy !== "upvotes" ? sortBy : undefined,
  })

  return (
    <div className="flex w-full flex-1 flex-col">
      {/* Full width telemetry bar */}
      <div className={directoryTelemetryBar}>
        <div>
          Showing <span className="font-semibold text-slate-900">{currentCount}</span> of{" "}
          <span className="font-semibold text-slate-900">{total}</span>
          {initialQuery && <> for &ldquo;{initialQuery}&rdquo;</>}
        </div>

        {initialQuery && <ClearSearchLink href={clearSearchHref} />}

        {!initialQuery && totalBuilds !== undefined && totalBuilds > 0 && (
          <div className="flex items-center gap-1.5 font-medium text-slate-700">
            <Sparkles className="size-3.5 text-amber-500" />
            <span>
              <strong className="font-semibold text-slate-900">{totalBuilds.toLocaleString()}</strong> Connected Builds
            </span>
          </div>
        )}
      </div>

      <ToolsFilterBar
        isSearch={Boolean(initialQuery)}
        selectedCategory={selectedCategory}
        onSelectCategory={handleCategoryChange}
        selectedPricing={selectedPricing}
        onSelectPricing={handlePricingChange}
        sortBy={sortBy}
        onSortChange={handleSortChange}
      />

      <div className="flex w-full flex-1 flex-col pb-8">
        <UpcomingMatches listings={upcomingMatches} />
        {(displayedTools.length > 0 || upcomingMatches.length === 0) && (
          <ToolList
            tools={displayedTools}
            showMedals={!initialQuery}
            searchQuery={initialQuery}
          />
        )}
        <LoadMoreButton
          href={nextPageHref}
          onLoadMore={fetchNextPage}
          isLoading={isFetchingNextPage}
          hasNextPage={Boolean(hasNextPage)}
        />
      </div>
    </div>
  )
}
