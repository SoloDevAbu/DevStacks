"use client"

import { useState, useMemo } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Wrench,
  ArrowBigUp,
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
import { PAID_PLACEMENT_DAYS } from "@/constants/placement"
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
import type { UserDashboardTool } from "@/db/queries/users/get-user-tools"

interface ToolsListProps {
  tools: UserDashboardTool[]
}

export const ToolsList = ({ tools }: ToolsListProps) => {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<DashboardStatusFilter>(
    DASHBOARD_STATUS_FILTER.ALL
  )
  const [upgradingTool, setUpgradingTool] = useState<UserDashboardTool | null>(
    null
  )
  const [weekTool, setWeekTool] =
    useState<UserDashboardTool | null>(null)
  const [offeredWeek, setOfferedWeek] = useState<SubmitWeek | null>(null)
  const [badgeTool, setBadgeTool] = useState<UserDashboardTool | null>(null)
  const [deletingTool, setDeletingTool] = useState<DeleteItemTarget | null>(
    null
  )
  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set())

  const openUpgrade = (tool: UserDashboardTool, week: SubmitWeek | null) => {
    setUpgradingTool(tool)
    setOfferedWeek(week)
  }

  useTrackSoonerOffers(tools, "tool")
  useListingDialogParams({
    listings: tools,
    onUpgrade: (tool) => openUpgrade(tool, tool.soonerWeek),
    onBadge: setBadgeTool,
    upgradedMessage: `Your developer tool's verified badge and ${PAID_PLACEMENT_DAYS} days of promoted placement then show once it is live, and we write its launch story after it is approved.`,
  })

  const activeTools = useMemo(() => {
    return tools.filter((t) => !deletedIds.has(t.id))
  }, [tools, deletedIds])

  const statusCounts = useMemo(() => {
    const counts = Object.fromEntries(
      Object.values(DASHBOARD_STATUS_FILTER).map((key) => [key, 0])
    ) as Record<DashboardStatusFilter, number>
    for (const item of activeTools) {
      counts.all += 1
      const status = item.status?.toLowerCase() as DashboardStatusFilter | undefined
      if (status && status in counts) counts[status] += 1
    }
    return counts
  }, [activeTools])

  const filteredTools = useMemo(() => {
    return activeTools.filter((tool) => {
      const matchesSearch =
        !searchQuery ||
        tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.tagline.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (tool.tags &&
          tool.tags.some((t) =>
            t.toLowerCase().includes(searchQuery.toLowerCase())
          ))

      const matchesStatus =
        statusFilter === DASHBOARD_STATUS_FILTER.ALL ||
        (tool.status && tool.status.toLowerCase() === statusFilter)

      return matchesSearch && matchesStatus
    })
  }, [activeTools, searchQuery, statusFilter])

  return (
    <div className="flex w-full flex-1 flex-col">
      {/* Filter & Search Bar */}
      <div className={dashboardFilterBar}>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-slate-800 uppercase">
            All Developer Tools ({activeTools.length})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-2.5 left-3 size-3.5 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter tools..."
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

      {/* Tools List */}
      {filteredTools.length === 0 ? (
        <Empty className="border-b border-dashed border-border bg-white px-6 py-16 md:px-8">
          <EmptyMedia variant="icon">
            <Wrench className="size-5" />
          </EmptyMedia>
          <EmptyHeader>
            <EmptyTitle>No developer tools found</EmptyTitle>
            <EmptyDescription>
              {activeTools.length === 0
                ? "You have not listed any developer tools or APIs yet."
                : "No tools match your current search query or filter."}
            </EmptyDescription>
          </EmptyHeader>
          {activeTools.length === 0 && (
            <EmptyContent>
              <Button
                size="sm"
                className="text-xs"
                render={<Link href={ROUTES.SUBMIT} />}
              >
                <PlusCircle className="mr-1.5 size-3.5" />
                List Your First Tool
              </Button>
            </EmptyContent>
          )}
        </Empty>
      ) : (
        <div className="flex flex-col">
          {filteredTools.map((tool) => {
            const isTopTier = tool.tier === TIER.PREMIUM_PLUS

            return (
              <div key={tool.id} className={dashboardRow}>
                {/* Header: Logo, Name, Badges & Action Buttons */}
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex items-start gap-3.5">
                    <ProductLogo
                      text={tool.name.slice(0, 2).toUpperCase()}
                      imageUrl={tool.logoUrl}
                      websiteUrl={tool.websiteUrl}
                      alt={tool.name}
                      className="size-12 shrink-0 rounded-xl border border-slate-200 text-sm shadow-2xs"
                    />

                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Clicking tool opens live or scheduled view-only page */}
                        {tool.status === DASHBOARD_STATUS_FILTER.APPROVED ? (
                          <Link
                            href={ROUTES.TOOL(tool.slug)}
                            target="_blank"
                            className="flex items-center gap-1.5 text-base font-bold text-slate-900 transition-colors hover:text-indigo-600"
                            title={
                              tool.goesLiveAt
                                ? "Open scheduled preview page"
                                : "Open live tool page"
                            }
                          >
                            <span>{tool.name}</span>
                            <ExternalLink className="size-3.5 text-slate-400" />
                          </Link>
                        ) : (
                          <span className="text-base font-bold text-slate-900" title="Not public yet">
                            {tool.name}
                          </span>
                        )}

                        <Badge
                          variant="outline"
                          className={cn(
                            "font-mono text-[10px] font-bold capitalize",
                            submissionStatusBadge(tool.status)
                          )}
                        >
                          {tool.status || "approved"}
                        </Badge>

                        <Badge
                          variant="outline"
                          className={upgradeBadge(
                            (tool.tier as Tier) || TIER.FREE
                          )}
                        >
                          {tool.tier || "free"}
                        </Badge>

                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] font-bold",
                            pricingBadgeColor(tool.pricing as Pricing)
                          )}
                        >
                          {tool.pricing}
                        </Badge>
                      </div>

                      <p className="max-w-2xl text-xs font-medium text-slate-600">
                        {tool.tagline}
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
                              aria-label="Edit tool"
                              render={
                                <Link
                                  href={ROUTES.DASHBOARD_TOOL_EDIT(tool.slug)}
                                />
                              }
                            />
                          }
                        >
                          <Edit3 className="size-3.5 text-slate-500" />
                        </TooltipTrigger>
                        <TooltipContent>Edit tool</TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              size="icon"
                              variant="outline"
                              onClick={() => setBadgeTool(tool)}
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
                                onClick={() => openUpgrade(tool, null)}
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
                                  href={ROUTES.DASHBOARD_TOOL_ANALYTICS(
                                    tool.slug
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
                                setDeletingTool({
                                  id: tool.id,
                                  name: tool.name,
                                  slug: tool.slug,
                                  itemType: "tool",
                                })
                              }
                              className={dashboardIconDeleteButton}
                              aria-label="Delete tool"
                            />
                          }
                        >
                          <Trash2 className="size-3.5" />
                        </TooltipTrigger>
                        <TooltipContent>Delete tool</TooltipContent>
                      </Tooltip>
                    </div>
                  </TooltipProvider>
                </div>

                <ListingStatusLine
                  listing={tool}
                  editHref={ROUTES.DASHBOARD_TOOL_EDIT(tool.slug)}
                  onLaunchSooner={() => openUpgrade(tool, tool.soonerWeek)}
                  onCompletePayment={() => openUpgrade(tool, null)}
                  onChangeWeek={() => setWeekTool(tool)}
                />

                <StoredFieldsNotice
                  listing={tool}
                  onApplied={() => router.refresh()}
                />

                <BadgeStatusNotice
                  name={tool.name}
                  slug={tool.slug}
                  type="tool"
                  websiteUrl={tool.websiteUrl}
                  tier={tool.tier}
                  status={tool.status}
                  badgeVerified={tool.badgeVerified}
                  badgeCheckFailures={tool.badgeCheckFailures}
                />

                {/* Metrics Bar */}
                <div className="grid grid-cols-2 divide-x rounded-lg border border-dashed border-border bg-slate-50/60 py-2 sm:grid-cols-4">
                  <div className="flex flex-col items-center px-3 py-1">
                    <span className="flex items-center gap-1 font-mono text-[10px] font-bold text-slate-400 uppercase">
                      <ArrowBigUp className="size-3 text-amber-500" />
                      Upvotes
                    </span>
                    <span className="text-sm font-black text-amber-600">
                      {tool.upvotesCount?.toLocaleString() ?? 0}
                    </span>
                  </div>

                  <div className="flex flex-col items-center px-3 py-1">
                    <span className="flex items-center gap-1 font-mono text-[10px] font-bold text-slate-400 uppercase">
                      <MessageSquare className="size-3 text-sky-500" />
                      Comments
                    </span>
                    <span className="text-sm font-black text-sky-600">
                      {tool.commentsCount?.toLocaleString() ?? 0}
                    </span>
                  </div>

                  <div className="flex flex-col items-center px-3 py-1">
                    <span className="flex items-center gap-1 font-mono text-[10px] font-bold text-slate-400 uppercase">
                      <Eye className="size-3 text-purple-500" />
                      Page Views
                    </span>
                    <span className="text-sm font-black text-purple-600">
                      {tool.viewsCount?.toLocaleString() ?? 0}
                    </span>
                  </div>

                  <div className="flex flex-col items-center px-3 py-1">
                    <span className="flex items-center gap-1 font-mono text-[10px] font-bold text-slate-400 uppercase">
                      <TrendingUp className="size-3 text-emerald-500" />
                      External Visits
                    </span>
                    <span className="text-sm font-black text-emerald-600">
                      {tool.externalVisitsCount?.toLocaleString() ?? 0}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Upgrade Tier Dialog */}
      {upgradingTool && (
        <UpgradeTierDialog
          isOpen={Boolean(upgradingTool)}
          onOpenChange={(open) => {
            if (!open) setUpgradingTool(null)
          }}
          item={{
            id: upgradingTool.id,
            name: upgradingTool.name,
            tier: upgradingTool.tier,
            status: upgradingTool.status,
            launchYear: upgradingTool.launchYear,
            launchWeek: upgradingTool.launchWeek,
            awaitingPayment: upgradingTool.awaitingPayment,
            itemType: "tool",
          }}
          offeredWeek={offeredWeek}
        />
      )}

      {weekTool && (
        <LaunchWeekDialog
          item={{
            id: weekTool.id,
            name: weekTool.name,
            tier: weekTool.tier,
            status: weekTool.status,
            launchYear: weekTool.launchYear,
            launchWeek: weekTool.launchWeek,
            awaitingPayment: weekTool.awaitingPayment,
            itemType: "tool",
          }}
          place={LAUNCH_FUNNEL_PLACE.DASHBOARD}
          onClose={() => setWeekTool(null)}
          onUpgrade={(week) => {
            setWeekTool(null)
            openUpgrade(weekTool, week)
          }}
          onBooked={() => {
            setWeekTool(null)
            router.refresh()
          }}
        />
      )}

      {/* Embed Badge Dialog for Owner */}
      {badgeTool && (
        <EmbedBadgeDialog
          isOpen={Boolean(badgeTool)}
          onClose={() => setBadgeTool(null)}
          name={badgeTool.name}
          slug={badgeTool.slug}
          type="tool"
          websiteUrl={badgeTool.websiteUrl}
        />
      )}
      {/* Delete Tool Confirmation Dialog */}
      {deletingTool && (
        <DeleteItemDialog
          isOpen={Boolean(deletingTool)}
          onOpenChange={(open) => {
            if (!open) setDeletingTool(null)
          }}
          item={deletingTool}
          onSuccess={(id) => {
            setDeletedIds((prev) => new Set(prev).add(id))
            router.refresh()
          }}
        />
      )}
    </div>
  )
}
