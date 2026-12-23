"use client"

import { usePathname } from "next/navigation"
import { ArrowUpRight, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  SIDEBAR_NAV,
  type NavItemBadge,
  type QuickStack,
} from "@/constants/navigation"
import { ROUTES } from "@/constants/routes"
import { CREATOR_SOCIALS } from "@/constants/site"
import { XIcon, LinkedInIcon } from "@/components/shared/icons"
import { IntentLink } from "@/components/shared/intent-link"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  sidebarContainer,
  sidebarNavGroup,
  sidebarNavSection,
  sidebarHeading,
  sidebarNavItem,
  sidebarNavItemActive,
  sidebarNavItemInactive,
  sidebarSocialLink,
  sidebarBadgeHot,
  sidebarBadgeNew,
  sidebarBadgeNeutral,
  quickStackChip,
  quickStackChipActive,
  sidebarPromoWrapper,
  sidebarPromoCard,
  sidebarSocialsWrapper,
} from "@/utils/styles"

const renderBadge = (badge?: NavItemBadge) => {
  if (!badge) return null
  const badgeClass =
    badge.variant === "hot"
      ? sidebarBadgeHot
      : badge.variant === "new"
        ? sidebarBadgeNew
        : sidebarBadgeNeutral
  return <span className={badgeClass}>{badge.text}</span>
}

interface LeftSidebarProps {
  quickStacks: QuickStack[]
}

export const LeftSidebar = ({ quickStacks }: LeftSidebarProps) => {
  const pathname = usePathname()

  return (
    <div className={sidebarContainer}>
      <div className={sidebarNavGroup}>
        {SIDEBAR_NAV.map((section) => (
          <div key={section.label} className={sidebarNavSection}>
            <p className={sidebarHeading}>{section.label}</p>
            <nav
              aria-label={section.label}
              className="flex flex-col gap-0.5 xl:gap-1"
            >
              {section.items.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== ROUTES.HOME && pathname.startsWith(item.href))

                return (
                  <IntentLink
                    key={item.name}
                    href={item.href}
                    className={cn(
                      sidebarNavItem,
                      isActive ? sidebarNavItemActive : sidebarNavItemInactive
                    )}
                  >
                    <span className="flex items-center gap-2 xl:gap-2.5">
                      <item.icon
                        className={cn(
                          "size-3.5 shrink-0 transition-colors xl:size-4",
                          isActive
                            ? "text-slate-900"
                            : "text-slate-400 group-hover:text-slate-700"
                        )}
                      />
                      <span>{item.name}</span>
                    </span>
                    {renderBadge(item.badge)}
                  </IntentLink>
                )
              })}
            </nav>
          </div>
        ))}

        {/* Popular Stacks Quick-Filter */}
        <div className="flex flex-col gap-1.5 xl:gap-2">
          <p className={sidebarHeading}>Popular Stacks</p>
          <div className="flex flex-wrap gap-1 xl:gap-1.5">
            {quickStacks.map((stack) => {
              const stackHref = ROUTES.TOOL_CATEGORY(stack.slug)
              const isStackActive = pathname === stackHref
              return (
                <IntentLink
                  key={stack.slug}
                  href={stackHref}
                  className={cn(
                    quickStackChip,
                    isStackActive && quickStackChipActive
                  )}
                >
                  {stack.name}
                </IntentLink>
              )
            })}
          </div>
        </div>
      </div>

      {/* Launch Promo Card */}
      <div className={sidebarPromoWrapper}>
        <div className={sidebarPromoCard}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex size-5.5 shrink-0 items-center justify-center rounded-md bg-indigo-50 text-indigo-600 xl:size-6">
                <Sparkles className="size-3" />
              </div>
              <p className="text-xs font-bold text-slate-900">
                Ready to Launch?
              </p>
            </div>
            <span className="shrink-0 rounded-md border border-indigo-200/80 bg-indigo-50/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-700">
              FREE
            </span>
          </div>

          <p className="mt-1 text-[11px] leading-snug text-slate-500 [@media(max-height:680px)]:hidden">
            Submit your product or developer tool to be discovered by engineers
            and AI.
          </p>

          <IntentLink
            href={ROUTES.SUBMIT}
            className="mt-2 inline-flex items-center gap-1 font-mono text-xs font-semibold text-indigo-600 hover:text-indigo-800"
          >
            Start Launch
            <ArrowUpRight className="size-3" />
          </IntentLink>
        </div>
      </div>

      {/* Creator Socials at Bottom of Left Sidebar */}
      <div className={sidebarSocialsWrapper}>
        <div className="flex items-center gap-1">
          <TooltipProvider delay={150}>
            <Tooltip>
              <TooltipTrigger
                render={
                  <a
                    href={CREATOR_SOCIALS.x}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Follow Abu Bakkar on X"
                    className={sidebarSocialLink}
                  />
                }
              >
                <XIcon className="size-3.5" />
              </TooltipTrigger>
              <TooltipContent side="top">X</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                render={
                  <a
                    href={CREATOR_SOCIALS.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Connect with Abu Bakkar on LinkedIn"
                    className={sidebarSocialLink}
                  />
                }
              >
                <LinkedInIcon className="size-3.5" />
              </TooltipTrigger>
              <TooltipContent side="top">LinkedIn</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>
    </div>
  )
}
