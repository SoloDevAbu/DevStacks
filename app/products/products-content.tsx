"use client"

import { useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { ProductList } from "@/components/shared/product-list"
import type { DbProduct } from "@/types/entities"
import { useInfiniteProducts } from "@/hooks/products/use-products"
import { ClearSearchLink } from "@/components/shared/clear-search-link"
import { UpcomingMatches } from "@/components/shared/upcoming-matches"
import type { SearchListing } from "@/db/queries/search/listings"
import { LoadMoreButton } from "@/components/shared/load-more-button"
import { buildPageHref } from "@/utils/pagination"
import {
  ProductsFilterBar,
  type ProductSortOption,
} from "@/components/products/products-filter-bar"
import { useScrollRestoration } from "@/hooks/shared/use-scroll-restoration"
import { directoryTelemetryBar } from "@/utils/styles"
import { ROUTES } from "@/constants/routes"

interface ProductsDirectoryContentProps {
  initialCategory?: string
  initialQuery?: string
  initialPricing?: string
  initialSortBy?: ProductSortOption
  initialPage?: number
  totalPages?: number
  initialProducts?: DbProduct[]
  upcomingMatches?: SearchListing[]
  totalCount?: number
}

export const ProductsDirectoryContent = ({
  initialCategory,
  initialQuery,
  initialPricing = "all",
  initialSortBy = "upvotes",
  initialPage = 1,
  totalPages,
  initialProducts = [],
  upcomingMatches = [],
  totalCount,
}: ProductsDirectoryContentProps) => {
  const router = useRouter()
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(
    initialCategory
  )
  const [selectedPricing, setSelectedPricing] = useState<string>(initialPricing)
  const [sortBy, setSortBy] = useState<ProductSortOption>(initialSortBy)

  const updateUrl = useCallback(
    (newCat?: string, newPricing?: string, newSort?: ProductSortOption) => {
      const params = new URLSearchParams()
      const cat = newCat !== undefined ? newCat : selectedCategory
      const prc = newPricing !== undefined ? newPricing : selectedPricing
      const srt = newSort !== undefined ? newSort : sortBy

      if (cat && cat.toLowerCase() !== "all") params.set("category", cat)
      if (prc && prc.toLowerCase() !== "all") params.set("pricing", prc)
      if (srt && srt !== "upvotes") params.set("sortBy", srt)
      if (initialQuery) params.set("q", initialQuery)

      const qs = params.toString()
      router.push(qs ? `${ROUTES.PRODUCTS}?${qs}` : ROUTES.PRODUCTS, {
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

  const handleSortChange = (sort: ProductSortOption) => {
    setSortBy(sort)
    updateUrl(selectedCategory, selectedPricing, sort)
  }

  const isInitialParams =
    selectedCategory === initialCategory &&
    selectedPricing === initialPricing &&
    sortBy === initialSortBy

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteProducts({
      category: selectedCategory,
      q: initialQuery,
      pricing: selectedPricing === "all" ? undefined : selectedPricing,
      sortBy: sortBy === "upvotes" ? "likes" : sortBy,
      limit: 20,
      initialPage,
      totalPages,
      initialData: isInitialParams ? initialProducts : undefined,
    })

  const displayedProducts =
    data?.pages.flatMap((page) => page) ??
    (isInitialParams ? initialProducts : [])

  const filterKey = `${selectedCategory ?? "all"}-${selectedPricing}-${sortBy}-${initialQuery ?? ""}`

  useScrollRestoration({
    key: "bmnl_products_scroll",
    filterKey,
    hasData: displayedProducts.length > 0,
  })

  const currentCount = displayedProducts.length
  const total = hasNextPage ? (totalCount ?? currentCount) : currentCount

  const currentPageParam =
    data?.pageParams && data.pageParams.length > 0
      ? (data.pageParams[data.pageParams.length - 1] as number)
      : initialPage

  const nextPage = currentPageParam + 1

  const nextPageHref = buildPageHref(ROUTES.PRODUCTS, nextPage, {
    category: selectedCategory,
    pricing: selectedPricing,
    sortBy: sortBy !== "upvotes" ? sortBy : undefined,
    q: initialQuery,
  })

  const clearSearchHref = buildPageHref(ROUTES.PRODUCTS, 1, {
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
      </div>

      <ProductsFilterBar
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
        {(displayedProducts.length > 0 || upcomingMatches.length === 0) && (
          <ProductList
            products={displayedProducts}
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
