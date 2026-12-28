"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Package,
  Heart,
  MessageSquare,
  Eye,
  ExternalLink,
  Edit3,
  BarChart2,
  Sparkles,
  Search,
  PlusCircle,
  TrendingUp,
  Code,
  Trash2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
  EmptyMedia,
} from "@/components/ui/empty"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { ProductLogo } from "@/components/shared/product-logo"
import { LaunchWeekDialog } from "@/components/shared/launch-week-dialog"
import { UpgradeTierDialog } from "@/components/dashboard/upgrade-tier-dialog"
import { BadgeStatusNotice } from "@/components/shared/badge-status-notice"
import { EmbedBadgeDialog } from "@/components/shared/embed-badge-dialog"
import {
  DeleteItemDialog,
  type DeleteItemTarget,
} from "@/components/dashboard/delete-item-dialog"
import { LAUNCH_FUNNEL_PLACE } from "@/constants/launches"
import { ROUTES } from "@/constants/routes"
import {
  DASHBOARD_STATUS_FILTER,
  type DashboardStatusFilter,
} from "@/constants/moderation"
import { ListingStatusLine } from "@/components/dashboard/listing-status-line"
import { StoredFieldsNotice } from "@/components/dashboard/stored-fields-notice"
import { ListingStatusFilter } from "@/components/dashboard/listing-status-filter"
import { useListingDialogParams } from "@/hooks/dashboard/use-listing-dialog-params"
import { useTrackSoonerOffers } from "@/hooks/dashboard/use-track-sooner-offers"
import { TIER, type Pricing, type Tier } from "@/constants/plans"
import {
  dashboardRow,
  dashboardFilterBar,
  dashboardActionGroup,
  dashboardIconButton,
  dashboardIconUpgradeButton,
  dashboardIconAnalyticsButton,
  dashboardIconDeleteButton,
  upgradeBadge,
} from "@/utils/dashboard/styles"
import { pricingBadgeColor, submissionStatusBadge } from "@/utils/styles"
import { cn } from "@/lib/utils"
import type { SubmitWeek } from "@/constants/routes"
import type { UserDashboardProduct } from "@/db/queries/users/get-user-products"

interface ProductsListProps {
  products: UserDashboardProduct[]
}

export const ProductsList = ({ products }: ProductsListProps) => {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<DashboardStatusFilter>(
    DASHBOARD_STATUS_FILTER.ALL
  )
  const [upgradingProduct, setUpgradingProduct] =
    useState<UserDashboardProduct | null>(null)
  const [weekProduct, setWeekProduct] =
    useState<UserDashboardProduct | null>(null)
  const [offeredWeek, setOfferedWeek] = useState<SubmitWeek | null>(null)
  const [badgeProduct, setBadgeProduct] = useState<UserDashboardProduct | null>(
    null
  )
  const [deletingProduct, setDeletingProduct] =
    useState<DeleteItemTarget | null>(null)
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set())

  const openUpgrade = (product: UserDashboardProduct, week: SubmitWeek | null) => {
    setUpgradingProduct(product)
    setOfferedWeek(week)
  }

  useTrackSoonerOffers(products, "product")
  useListingDialogParams({
    listings: products,
    onUpgrade: (product) => openUpgrade(product, product.soonerWeek),
    onBadge: setBadgeProduct,
    upgradedMessage:
      "Your product's verified badge and promoted placement then show once it is live, and we write its launch story after it is approved.",
  })

  const activeProducts = useMemo(() => {
    return products.filter((p) => !deletedIds.has(p.id))
  }, [products, deletedIds])

  const statusCounts = useMemo(() => {
    const counts = Object.fromEntries(
      Object.values(DASHBOARD_STATUS_FILTER).map((key) => [key, 0])
    ) as Record<DashboardStatusFilter, number>
    for (const item of activeProducts) {
      counts.all += 1
      const status = item.status?.toLowerCase() as DashboardStatusFilter | undefined
      if (status && status in counts) counts[status] += 1
    }
    return counts
  }, [activeProducts])

  const filteredProducts = useMemo(() => {
    return activeProducts.filter((product) => {
      const matchesSearch =
        !searchQuery ||
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.tagline.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (product.tags &&
          product.tags.some((t) =>
            t.toLowerCase().includes(searchQuery.toLowerCase())
          ))

      const matchesStatus =
        statusFilter === DASHBOARD_STATUS_FILTER.ALL ||
        (product.status && product.status.toLowerCase() === statusFilter)

      return matchesSearch && matchesStatus
    })
  }, [activeProducts, searchQuery, statusFilter])

  return (
    <div className="flex w-full flex-1 flex-col">
      {/* Filter & Search Bar */}
      <div className={dashboardFilterBar}>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-slate-800 uppercase">
            All Products ({activeProducts.length})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-2.5 left-3 size-3.5 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter products..."
              className="h-8 border border-dashed border-slate-200 pl-8 text-xs focus-visible:bg-white"
            />
          </div>

          <ListingStatusFilter
            value={statusFilter}
            onChange={setStatusFilter}
            counts={statusCounts}
          />
        </div>
      </div>

      {/* Products List */}
      {filteredProducts.length === 0 ? (
        <Empty className="border-b border-dashed border-border bg-white px-6 py-16 md:px-8">
          <EmptyMedia variant="icon">
            <Package className="size-5" />
          </EmptyMedia>
          <EmptyHeader>
            <EmptyTitle>No products found</EmptyTitle>
            <EmptyDescription>
              {activeProducts.length === 0
                ? "You have not submitted any applications or products yet."
                : "No products match your current search query or filter."}
            </EmptyDescription>
          </EmptyHeader>
          {activeProducts.length === 0 && (
            <EmptyContent>
              <Button
                size="sm"
                className="text-xs"
                render={<Link href={ROUTES.SUBMIT_PRODUCT} />}
              >
                <PlusCircle className="mr-1.5 size-3.5" />
                Submit Your First Product
              </Button>
            </EmptyContent>
          )}
        </Empty>
      ) : (
        <div className="flex flex-col">
          {filteredProducts.map((product) => {
            const isTopTier = product.tier === TIER.PREMIUM_PLUS

            return (
              <div key={product.id} className={dashboardRow}>
                {/* Header: Logo, Name, Badges & Action Buttons */}
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex items-start gap-3.5">
                    <ProductLogo
                      text={product.name.slice(0, 2).toUpperCase()}
                      imageUrl={product.logoUrl}
                      websiteUrl={product.websiteUrl}
                      alt={product.name}
                      className="size-12 shrink-0 rounded-xl border border-slate-200 text-sm shadow-2xs"
                    />

                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Clicking product opens live or scheduled view-only page */}
                        {product.status === DASHBOARD_STATUS_FILTER.APPROVED ? (
                          <Link
                            href={ROUTES.PRODUCT(product.slug)}
                            target="_blank"
                            className="flex items-center gap-1.5 text-base font-bold text-slate-900 transition-colors hover:text-indigo-600"
                            title={
                              product.goesLiveAt
                                ? "Open scheduled preview page"
                                : "Open live product page"
                            }
                          >
                            <span>{product.name}</span>
                            <ExternalLink className="size-3.5 text-slate-400" />
                          </Link>
                        ) : (
                          <span className="text-base font-bold text-slate-900" title="Not public yet">
                            {product.name}
                          </span>
                        )}

                        <Badge
                          variant="outline"
                          className={cn(
                            "font-mono text-[10px] font-bold capitalize",
                            submissionStatusBadge(product.status)
                          )}
                        >
                          {product.status || "approved"}
                        </Badge>

                        <Badge
                          variant="outline"
                          className={upgradeBadge(
                            (product.tier as Tier) || TIER.FREE
                          )}
                        >
                          {product.tier || "free"}
                        </Badge>

                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] font-bold",
                            pricingBadgeColor(product.pricing as Pricing)
                          )}
                        >
                          {product.pricing}
                        </Badge>
                      </div>

                      <p className="max-w-2xl text-xs font-medium text-slate-600">
                        {product.tagline}
                      </p>
                    </div>
                  </div>

                  {/* Actions Group: Edit, Badge, Upgrade, Analytics, Delete */}
                  <TooltipProvider delay={150}>
                    <div className={dashboardActionGroup}>
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              size="icon"
                              variant="outline"
                              className={dashboardIconButton}
                              aria-label="Edit product"
                              render={
                                <Link
                                  href={ROUTES.DASHBOARD_PRODUCT_EDIT(
                                    product.slug
                                  )}
                                />
                              }
                            />
                          }
                        >
                          <Edit3 className="size-3.5 text-slate-500" />
                        </TooltipTrigger>
                        <TooltipContent>Edit product</TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              size="icon"
                              variant="outline"
                              onClick={() => setBadgeProduct(product)}
                              className={dashboardIconButton}
                              aria-label="Get embed badge and AI prompt"
                            />
                          }
                        >
                          <Code className="size-3.5 text-slate-500" />
                        </TooltipTrigger>
                        <TooltipContent>Embed badge</TooltipContent>
                      </Tooltip>

                      {!isTopTier && (
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                size="icon"
                                variant="outline"
                                onClick={() => openUpgrade(product, null)}
                                className={dashboardIconUpgradeButton}
                                aria-label="Upgrade tier"
                              />
                            }
                          >
                            <Sparkles className="size-3.5 text-amber-600" />
                          </TooltipTrigger>
                          <TooltipContent>Upgrade tier</TooltipContent>
                        </Tooltip>
                      )}

                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              size="icon"
                              className={dashboardIconAnalyticsButton}
                              aria-label="View analytics"
                              render={
                                <Link
                                  href={ROUTES.DASHBOARD_PRODUCT_ANALYTICS(
                                    product.slug
                                  )}
                                />
                              }
                            />
                          }
                        >
                          <BarChart2 className="size-3.5 text-indigo-300" />
                        </TooltipTrigger>
                        <TooltipContent>View analytics</TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              size="icon"
                              variant="outline"
                              onClick={() =>
                                setDeletingProduct({
                                  id: product.id,
                                  name: product.name,
                                  slug: product.slug,
                                  itemType: "product",
                                })
                              }
                              className={dashboardIconDeleteButton}
                              aria-label="Delete product"
                            />
                          }
                        >
                          <Trash2 className="size-3.5" />
                        </TooltipTrigger>
                        <TooltipContent>Delete product</TooltipContent>
                      </Tooltip>
                    </div>
                  </TooltipProvider>
                </div>

                <ListingStatusLine
                  listing={product}
                  editHref={ROUTES.DASHBOARD_PRODUCT_EDIT(product.slug)}
                  onLaunchSooner={() => openUpgrade(product, product.soonerWeek)}
                  onCompletePayment={() => openUpgrade(product, null)}
                  onChangeWeek={() => setWeekProduct(product)}
                />

                <StoredFieldsNotice
                  listing={product}
                  onApplied={() => router.refresh()}
                />

                <BadgeStatusNotice
                  name={product.name}
                  slug={product.slug}
                  type="product"
                  websiteUrl={product.websiteUrl}
                  tier={product.tier}
                  status={product.status}
                  badgeVerified={product.badgeVerified}
                  badgeCheckFailures={product.badgeCheckFailures}
                />

                {/* Metrics Bar */}
                <div className="grid grid-cols-2 divide-x rounded-lg border border-dashed border-border bg-slate-50/60 py-2 sm:grid-cols-4">
                  <div className="flex flex-col items-center px-3 py-1">
                    <span className="flex items-center gap-1 font-mono text-[10px] font-bold text-slate-400 uppercase">
                      <Heart className="size-3 text-rose-500" />
                      Upvotes
                    </span>
                    <span className="text-sm font-black text-rose-600">
                      {product.likesCount?.toLocaleString() ?? 0}
                    </span>
                  </div>

                  <div className="flex flex-col items-center px-3 py-1">
                    <span className="flex items-center gap-1 font-mono text-[10px] font-bold text-slate-400 uppercase">
                      <MessageSquare className="size-3 text-sky-500" />
                      Comments
                    </span>
                    <span className="text-sm font-black text-sky-600">
                      {product.commentsCount?.toLocaleString() ?? 0}
                    </span>
                  </div>

                  <div className="flex flex-col items-center px-3 py-1">
                    <span className="flex items-center gap-1 font-mono text-[10px] font-bold text-slate-400 uppercase">
                      <Eye className="size-3 text-purple-500" />
                      Page Views
                    </span>
                    <span className="text-sm font-black text-purple-600">
                      {product.viewsCount?.toLocaleString() ?? 0}
                    </span>
                  </div>

                  <div className="flex flex-col items-center px-3 py-1">
                    <span className="flex items-center gap-1 font-mono text-[10px] font-bold text-slate-400 uppercase">
                      <TrendingUp className="size-3 text-emerald-500" />
                      External Visits
                    </span>
                    <span className="text-sm font-black text-emerald-600">
                      {product.externalVisitsCount?.toLocaleString() ?? 0}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Upgrade Tier Dialog */}
      {upgradingProduct && (
        <UpgradeTierDialog
          isOpen={Boolean(upgradingProduct)}
          onOpenChange={(open) => {
            if (!open) setUpgradingProduct(null)
          }}
          item={{
            id: upgradingProduct.id,
            name: upgradingProduct.name,
            tier: upgradingProduct.tier,
            status: upgradingProduct.status,
            launchYear: upgradingProduct.launchYear,
            launchWeek: upgradingProduct.launchWeek,
            awaitingPayment: upgradingProduct.awaitingPayment,
            itemType: "product",
          }}
          offeredWeek={offeredWeek}
        />
      )}

      {weekProduct && (
        <LaunchWeekDialog
          item={{
            id: weekProduct.id,
            name: weekProduct.name,
            tier: weekProduct.tier,
            status: weekProduct.status,
            launchYear: weekProduct.launchYear,
            launchWeek: weekProduct.launchWeek,
            awaitingPayment: weekProduct.awaitingPayment,
            itemType: "product",
          }}
          place={LAUNCH_FUNNEL_PLACE.DASHBOARD}
          onClose={() => setWeekProduct(null)}
          onUpgrade={(week) => {
            setWeekProduct(null)
            openUpgrade(weekProduct, week)
          }}
          onBooked={() => {
            setWeekProduct(null)
            router.refresh()
          }}
        />
      )}

      {/* Embed Badge Dialog for Owner */}
      {badgeProduct && (
        <EmbedBadgeDialog
          isOpen={Boolean(badgeProduct)}
          onClose={() => setBadgeProduct(null)}
          name={badgeProduct.name}
          slug={badgeProduct.slug}
          type="product"
          websiteUrl={badgeProduct.websiteUrl}
        />
      )}
      {/* Delete Product Confirmation Dialog */}
      {deletingProduct && (
        <DeleteItemDialog
          isOpen={Boolean(deletingProduct)}
          onOpenChange={(open) => {
            if (!open) setDeletingProduct(null)
          }}
          item={deletingProduct}
          onSuccess={(id) => {
            setDeletedIds((prev) => new Set(prev).add(id))
            router.refresh()
          }}
        />
      )}
    </div>
  )
}
