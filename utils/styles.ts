import { cn } from "@/lib/utils"
import {
  TIER,
  PRICING_COLORS,
  type Tier,
  type Pricing,
} from "@/constants/plans"
import { ITEM_KIND, type ItemKind } from "@/constants/items"

export const tierCardBg = (tier: Tier) =>
  cn(
    tier === TIER.FREE
      ? "hover:bg-slate-50/50"
      : tier === TIER.PREMIUM
        ? "bg-blue-50/50 hover:bg-blue-100/50"
        : "bg-amber-50/50 hover:bg-amber-100/50"
  )

export const tierContentBg = (tier: Tier) =>
  tier === TIER.FREE ? "bg-white/50" : "bg-transparent"

export const tierShimmerGradient = (tier: Tier) =>
  tier === TIER.PREMIUM
    ? "bg-[linear-gradient(110deg,transparent_35%,rgba(219,234,254,0.6)_50%,transparent_65%)]"
    : "bg-[linear-gradient(110deg,transparent_35%,rgba(254,243,199,0.6)_50%,transparent_65%)]"

export const pricingBadgeColor = (pricing: Pricing) => PRICING_COLORS[pricing]

export const rankMedal =
  "h-9 w-7 shrink-0 transition-transform group-hover:scale-105"
export const rankMedalCompact = "h-6 w-5"
export const medalRibbon = "fill-blue-600"
export const medalRibbonFold = "fill-blue-800"
export const rankNumber =
  "w-5 shrink-0 text-center text-xs font-semibold text-slate-400"

export const planName = "inline-flex items-center gap-1 font-bold"

export const directoryCard =
  "group relative z-0 cursor-pointer rounded-none p-0 transition-colors"

export const directoryCardContent =
  "relative flex items-center gap-3 overflow-hidden px-3.5 py-3.5 sm:gap-4 sm:px-6 sm:py-4 md:gap-6 md:py-5"

export const cardPricingBadge =
  "rounded-none border-transparent px-2 py-0.5 text-[10px] sm:px-2.5 sm:py-1 sm:text-[11px]"
export const cardLogo =
  "size-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 text-lg sm:size-14 sm:rounded-xl sm:text-xl"

export const tagBadge =
  "inline-flex items-center rounded-md border border-slate-200/60 bg-slate-100/50 px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-100 transition-colors"

export const externalVisitButton =
  "relative z-10 h-8 gap-1 rounded-lg border-slate-200 bg-white px-2.5 text-xs text-slate-700 hover:bg-slate-50 transition-colors"

export const sectionHeaderWrapper =
  "flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-dashed border-border bg-white px-4 py-3.5 sm:px-6 sm:py-4 md:px-8"

export const sectionGridWrapper =
  "grid grid-cols-1 gap-4 border-b border-dashed border-border px-6 py-6 md:px-8"

export const sectionWrapper =
  "border-b border-dashed border-border px-6 py-8 md:px-8 md:py-10"

export const DETAIL_SECTION_THEMES = {
  blue: {
    headerBg: "bg-linear-to-r from-blue-50/80 via-indigo-50/20 to-transparent",
    titleColor: "text-blue-700",
    subtitleColor: "text-blue-600/75",
    iconColor: "text-blue-600",
  },
  emerald: {
    headerBg: "bg-linear-to-r from-emerald-50/80 via-teal-50/20 to-transparent",
    titleColor: "text-emerald-700",
    subtitleColor: "text-emerald-600/75",
    iconColor: "text-emerald-600",
  },
  amber: {
    headerBg: "bg-linear-to-r from-amber-50/80 via-orange-50/20 to-transparent",
    titleColor: "text-amber-800",
    subtitleColor: "text-amber-700/75",
    iconColor: "text-amber-600",
  },
  orange: {
    headerBg: "bg-linear-to-r from-orange-50/80 via-amber-50/20 to-transparent",
    titleColor: "text-orange-700",
    subtitleColor: "text-orange-600/75",
    iconColor: "text-orange-600",
  },
  sky: {
    headerBg: "bg-linear-to-r from-sky-50/80 via-blue-50/20 to-transparent",
    titleColor: "text-sky-700",
    subtitleColor: "text-sky-600/75",
    iconColor: "text-sky-600",
  },
  violet: {
    headerBg:
      "bg-linear-to-r from-violet-50/80 via-purple-50/20 to-transparent",
    titleColor: "text-violet-700",
    subtitleColor: "text-violet-600/75",
    iconColor: "text-violet-600",
  },
  indigo: {
    headerBg:
      "bg-linear-to-r from-indigo-50/80 via-violet-50/20 to-transparent",
    titleColor: "text-indigo-700",
    subtitleColor: "text-indigo-600/75",
    iconColor: "text-indigo-600",
  },
  teal: {
    headerBg: "bg-linear-to-r from-teal-50/85 via-cyan-50/25 to-transparent",
    titleColor: "text-teal-800",
    subtitleColor: "text-teal-700/75",
    iconColor: "text-teal-600",
  },
  cyan: {
    headerBg: "bg-linear-to-r from-cyan-50/80 via-sky-50/20 to-transparent",
    titleColor: "text-cyan-800",
    subtitleColor: "text-cyan-700/75",
    iconColor: "text-cyan-600",
  },
  purple: {
    headerBg: "bg-linear-to-r from-purple-50/80 via-pink-50/20 to-transparent",
    titleColor: "text-purple-700",
    subtitleColor: "text-purple-600/75",
    iconColor: "text-purple-600",
  },
  slate: {
    headerBg: "bg-linear-to-r from-slate-100/90 via-slate-50/50 to-transparent",
    titleColor: "text-slate-800",
    subtitleColor: "text-slate-500",
    iconColor: "text-slate-600",
  },
} as const

export type DetailSectionThemeKey = keyof typeof DETAIL_SECTION_THEMES

export const detailSectionHeaderBase =
  "flex flex-col gap-1 border-b border-dashed border-border px-6 py-4 sm:flex-row sm:items-center sm:justify-between md:px-8"

export const detailSectionHeading =
  "flex items-center gap-2 font-mono text-xs font-bold tracking-wider uppercase sm:text-sm"

export const detailSectionSubtitle = "text-xs font-medium"

export const detailSectionContent = "px-6 py-6 md:px-8 bg-white"

export const detailSectionText =
  "max-w-4xl text-xs sm:text-sm leading-relaxed wrap-break-word whitespace-pre-line text-slate-700"

export const sectionHeadingTitle =
  "flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-slate-900 uppercase sm:text-sm"

export const sectionHeadingSubtitle = "text-xs text-slate-500"

export const sectionHeaderBox =
  "flex flex-col gap-1 border-b border-dashed border-border bg-slate-50/50 px-6 py-4.5 md:px-8"

export const sectionContentBox = "px-6 py-6 md:px-8"

export const specContainer =
  "flex flex-col divide-y divide-dashed divide-border bg-white"

export const specRow =
  "flex flex-col gap-2 px-6 py-4.5 transition-colors hover:bg-slate-50/30 sm:flex-row sm:items-center sm:justify-between md:px-8"

export const specRowHeader = "flex items-center gap-2.5"

export const specBadge =
  "inline-flex size-5 shrink-0 items-center justify-center rounded-sm bg-slate-100 font-mono text-[10px] font-bold text-slate-700"

export const specRowTitle =
  "font-mono text-xs font-bold tracking-wider text-slate-900 uppercase"

export const specRowValue = "text-xs font-bold text-slate-900 sm:text-sm"

export const productSpecsContainer = specContainer
export const toolSpecsContainer = specContainer
export const specItemBox = specRow
export const specItemLabel = specRowTitle
export const specItemValue = specRowValue

export const toolDeepDiveContainer =
  "flex flex-col divide-y divide-dashed divide-border bg-white"

export const deepDiveSectionTitle = sectionHeadingTitle

export const deepDiveItem =
  "flex flex-col gap-2 px-6 py-5 transition-colors hover:bg-slate-50/30 md:px-8"

export const deepDiveItemHeader = "flex items-center gap-2.5"

export const deepDiveItemTitle =
  "flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-slate-900 uppercase"

export const deepDiveItemText = detailSectionText

export const deepDiveSubSection = deepDiveItem
export const deepDiveSubSectionHeader = deepDiveItemHeader
export const deepDiveSubHeading = deepDiveItemTitle
export const deepDiveSubSubtitle = "text-[11px] text-slate-500"
export const deepDiveSubSectionBody = "bg-transparent"
export const deepDiveSubSectionText = detailSectionText

export const faqContainer =
  "flex flex-col divide-y divide-dashed divide-border bg-white"

export const faqItem =
  "flex flex-col gap-2 px-6 py-5 transition-colors hover:bg-slate-50/30 md:px-8"

export const faqQuestionHeader = "flex items-center gap-2.5"

export const faqQuestionText = "text-xs sm:text-sm font-bold text-slate-900"

export const faqAnswerBody = "bg-transparent"

export const faqAnswerText =
  "max-w-4xl text-xs sm:text-sm leading-relaxed wrap-break-word whitespace-pre-line text-slate-600"

export const upvoteButton =
  "relative z-10 h-7.5 gap-1 rounded-none px-2 text-xs font-bold transition-colors sm:h-8 sm:gap-1.5 sm:px-3 sm:text-sm"

export const upvoteButtonActive =
  "border-amber-400 bg-amber-50 text-amber-800 hover:bg-amber-100"

export const upvoteButtonInactive =
  "border-slate-400 bg-white text-slate-900 hover:border-amber-400 hover:bg-amber-50"

export const upvoteButtonDetail =
  "h-8 gap-2 rounded-lg px-3 text-white hover:text-white"

export const upvoteButtonDetailActive =
  "border-amber-700 bg-amber-700 hover:bg-amber-800"

export const upvoteButtonDetailInactive =
  "border-slate-900 bg-slate-900 hover:bg-slate-800"

export const bookmarkButtonActive =
  "gap-2 rounded-lg border-indigo-300 bg-indigo-50 text-indigo-600 hover:bg-indigo-100/80 transition-colors"

export const bookmarkButtonInactive =
  "gap-2 rounded-lg border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors"

export const discoveryCard =
  "group flex flex-col rounded-none bg-white transition-colors hover:border-slate-300"

export const freshBadge =
  "inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-amber-700 border border-amber-200/60 uppercase"

export const momentumBadge =
  "inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-emerald-700 border border-emerald-200/60 uppercase"

export const filterPillActive =
  "bg-indigo-50 font-semibold text-indigo-600 hover:text-indigo-700"

export const filterPillInactive =
  "font-medium text-slate-600 hover:text-slate-900"

export const infiniteScrollLoader =
  "flex items-center justify-center gap-2 py-8 text-center text-xs font-medium text-slate-500"

export const infiniteScrollEndMessage =
  "py-8 text-center text-xs font-medium text-slate-400 border-t border-dashed border-border"

export const agentFooterWrapper =
  "border-t border-dashed border-border bg-amber-50/20 px-6 py-4 text-xs md:px-8"

export const agentFooterLabel =
  "font-mono text-xs font-bold tracking-widest text-blue-700 uppercase"

export const agentFooterBadge =
  "py-0.2 rounded border border-blue-600/30 bg-blue-600/10 px-1 font-mono text-[9px] font-bold text-blue-800"

export const agentFooterLink =
  "inline-flex min-h-6 items-center font-mono text-xs text-slate-600 hover:text-slate-900 transition-colors underline-offset-2 hover:underline"

export const agentFooterDot = "text-slate-300 select-none"

export const toolBuildsBadge =
  "inline-flex items-center gap-1 rounded-md border border-blue-200/80 bg-blue-50/80 px-2 py-0.5 text-xs font-semibold text-blue-700 hover:bg-blue-100/80 transition-colors"

export const cardCommentIcon =
  "size-3 sm:size-3.5 shrink-0 text-slate-400 transition-colors group-hover/comment:text-slate-600"
export const cardCommentGroup =
  "group/comment inline-flex shrink-0 items-center gap-1 text-[11px] sm:text-xs font-medium text-slate-500 transition-colors hover:text-slate-700"

export const cardTagIcon = "size-3 sm:size-3.5 shrink-0 text-slate-400"
export const cardTagsGroup =
  "flex min-w-0 items-center gap-1 sm:gap-1.5 overflow-hidden flex-nowrap"
export const cardTagBadge =
  "truncate shrink-0 rounded-md border border-slate-200/80 bg-slate-100/70 px-1.5 py-0 text-[10px] sm:px-2 sm:py-0.5 sm:text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/60 max-w-[120px]"

export const socialIconButton =
  "flex size-8 items-center justify-center rounded-lg border border-slate-200/80 bg-white shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50"
export const socialIconImage = "size-4 object-contain"

export const specPlatformBadge =
  "inline-flex items-center gap-1.5 rounded-md border border-slate-200/80 bg-slate-50/80 px-2 py-0.5 text-xs font-medium text-slate-700"

export const toolViewsPill =
  "inline-flex items-center gap-1 text-xs font-medium text-slate-400"

export const toolHeroBadge =
  "inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-3 py-1 text-[11px] font-semibold text-indigo-700 backdrop-blur-xs"

export const toolHeroStatPill =
  "inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white/80 px-2.5 py-1 text-xs font-medium text-slate-700 shadow-2xs backdrop-blur-xs"

export const heroStatPill = toolHeroStatPill

export const homeHeroRotatingText =
  "inline-block min-w-[14ch] font-bold text-blue-600 dark:text-blue-400 transition-all duration-200 ease-out"

export const homeHeroBadge =
  "h-6.5 gap-1.5 rounded-full border-slate-200/90 bg-white/90 px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs backdrop-blur-xs transition-colors hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-900"

export const homeHeroBadgeDot =
  "size-1.5 shrink-0 rounded-full bg-blue-600 dark:bg-blue-400"

export const homeLaunchSectionContainer =
  "flex flex-col gap-3 border-b border-dashed border-border bg-linear-to-r from-blue-50/70 via-indigo-50/40 to-white px-4 py-5 sm:px-6 md:px-8"

export const primaryActionButton =
  "shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-slate-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"

export const toolFilterButton =
  "relative z-10 h-7.5 gap-1.5 rounded-lg px-2.5 text-xs transition-colors"

export const sidebarContainer =
  "flex h-full flex-col overflow-y-auto scrollbar-none p-3.5 xl:p-5 2xl:p-6 [@media(max-height:720px)]:p-2.5 select-none"

export const sidebarNavGroup =
  "flex flex-col gap-3.5 xl:gap-5 [@media(max-height:720px)]:gap-2"

export const sidebarNavSection = "flex flex-col gap-1 xl:gap-1.5"

export const sidebarHeading =
  "font-mono text-[10px] xl:text-[11px] font-bold tracking-wider text-slate-400 uppercase select-none"

export const sidebarNavItem =
  "group relative flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 xl:py-2 text-xs font-medium transition-all"

export const sidebarNavItemActive =
  "bg-slate-100 text-slate-900 font-semibold border border-slate-200/80 shadow-2xs"

export const sidebarNavItemInactive =
  "text-slate-600 hover:bg-slate-100/80 hover:text-slate-950"

export const sidebarSocialLink =
  "flex size-6 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900"

export const sidebarBadgeHot =
  "rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-700 border border-amber-500/20"

export const sidebarBadgeNew =
  "rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 border border-emerald-500/20"

export const sidebarBadgeNeutral =
  "rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600 border border-slate-200"

export const categoryChip =
  "inline-flex items-center gap-1 rounded-md border border-slate-200/80 bg-white px-2 py-0.5 xl:py-1 text-[11px] font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition-colors shadow-2xs"

export const categoryChipActive =
  "border-indigo-200 bg-indigo-50 font-semibold text-indigo-700"

export const sidebarPromoWrapper =
  "mt-4 xl:mt-5 [@media(max-height:720px)]:mt-2.5 flex flex-col gap-2 xl:gap-2.5 border-t border-dashed border-border pt-3 xl:pt-3.5 [@media(max-height:720px)]:pt-2"

export const sidebarPromoCard =
  "relative overflow-hidden rounded-xl border border-dashed border-border bg-linear-to-b from-slate-50/90 to-white p-3 xl:p-3.5 [@media(max-height:720px)]:p-2.5 transition-all"

export const sidebarSocialsWrapper =
  "mt-auto flex items-center justify-end px-1 pt-2"

export const spotlightCard =
  "group relative rounded-xl border border-dashed border-border bg-linear-to-b from-slate-50/60 via-white to-white p-4 transition-all hover:border-slate-300 hover:shadow-2xs"

export const sponsorCard =
  "group/sponsor relative rounded-none border border-dashed border-indigo-200/90 bg-linear-to-br from-indigo-50/60 via-white to-violet-50/40 p-4 transition-all hover:border-indigo-400 hover:shadow-xs"

export const trendingDevtoolRow =
  "group flex items-center justify-between gap-3 rounded-lg border border-transparent p-2 transition-all hover:border-slate-200/80 hover:bg-slate-50"

export const navbarSearchWrapper =
  "relative flex w-full max-w-sm items-center transition-all"

export const navbarSearchInput =
  "h-9 w-full rounded-lg border border-dashed border-slate-200 bg-slate-50/70 pr-12 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus-visible:border-slate-400 focus-visible:bg-white focus-visible:ring-0 shadow-2xs transition-all"

export const navbarSearchButton =
  "group flex h-9 w-52 md:w-64 lg:w-72 xl:w-80 cursor-pointer items-center justify-between rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-3 text-xs text-slate-400 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-100/70"

export const commandFooter =
  "flex items-center justify-between border-t border-dashed border-border bg-slate-50/70 px-3.5 py-2 text-[11px] text-muted-foreground select-none"

export const navbarNavLink =
  "shrink-0 text-xs font-semibold text-slate-600 transition-colors hover:text-slate-950"

export const navbarNavLinkActive = "text-slate-950 font-bold"

export const siteFooterWrapper =
  "border-t border-dashed border-border bg-slate-50/40"

export const siteFooterBrandSection =
  "flex flex-col gap-4 border-b border-dashed border-border bg-linear-to-r from-amber-50/80 via-orange-50/20 to-transparent px-6 py-8 sm:flex-row sm:items-center sm:justify-between md:px-8 md:py-9"

export const siteFooterNavGrid =
  "grid grid-cols-2 gap-8 px-6 py-10 sm:grid-cols-3 md:gap-10 md:px-8 md:py-12"

export const siteFooterGrid = siteFooterNavGrid

export const siteFooterColHeading =
  "font-mono text-xs font-bold tracking-wider text-slate-900 uppercase"

export const siteFooterLink =
  "text-xs text-slate-600 hover:text-slate-950 transition-colors"

export const agentProtocolTray =
  "flex flex-wrap items-center gap-x-2.5 gap-y-2 border-y border-dashed border-border bg-linear-to-r from-blue-50/80 via-indigo-50/25 to-transparent px-6 py-5 font-mono text-xs text-slate-700 md:px-8 md:py-6"

export const siteFooterBottomStrip =
  "flex flex-col items-start justify-between gap-2.5 border-t border-dashed border-border bg-white px-6 pt-6 pb-12 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:gap-4 md:px-8 md:pt-8 md:pb-14"

export const footerAiSection =
  "flex flex-col gap-3 border-b border-dashed border-border px-6 py-6 sm:flex-row sm:items-center sm:justify-between md:px-8 md:py-8"

export const footerAiTrayLabel =
  "font-mono text-xs font-bold tracking-wider text-slate-700 uppercase"

export const footerAiButton =
  "relative z-10 flex items-center justify-center gap-1.5 rounded-md border border-slate-200/80 bg-white/90 px-2.5 py-1 text-xs font-medium text-slate-700 transition-all hover:bg-slate-50 hover:shadow-2xs"

export const footerSocialIconButton =
  "relative z-10 flex size-8 items-center justify-center rounded-md border border-slate-200/80 bg-white transition-all hover:bg-slate-50 hover:shadow-2xs"

export const featuredOnSection =
  "flex flex-col gap-3.5 overflow-hidden border-t border-dashed border-border bg-white px-6 py-5 md:px-8 md:py-6"

export const featuredOnLabel =
  "font-mono text-xs font-bold tracking-wider text-slate-700 uppercase"

export const homeAboutSection =
  "flex flex-col gap-3 border-b border-dashed border-border bg-white px-6 py-6 md:px-8"

export const proseParagraph = "max-w-3xl text-sm leading-relaxed text-slate-600"

export const aboutSectionBlock =
  "flex flex-col gap-2 border-b border-dashed border-border bg-white px-6 py-6 md:px-8"

export const aboutSectionTitle = "text-base font-bold text-slate-900"

export const featuredOnMarqueeWrapper =
  "group relative flex w-full items-center overflow-hidden"

export const featuredOnMarqueeTrack =
  "flex shrink-0 items-center gap-6 pr-6 animate-marquee"

export const featuredOnMarqueeFadeLeft =
  "pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-linear-to-r from-white to-transparent"

export const featuredOnMarqueeFadeRight =
  "pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-linear-to-l from-white to-transparent"

export const featuredOnBadgeLink =
  "relative inline-flex shrink-0 items-center transition-opacity hover:opacity-90"

export const featuredOnBadgeImage =
  "h-9 sm:h-10 w-auto max-w-none object-contain transition-transform duration-200 hover:scale-[1.03]"

export const makerBadge =
  "inline-flex items-center gap-1.5 rounded-md border border-slate-200/80 bg-slate-50/70 px-2 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-100/80 transition-colors"

export const mediaGalleryGrid =
  "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3"

export const mediaThumbnail =
  "group relative overflow-hidden rounded-lg border border-dashed border-border bg-slate-100 aspect-video"

export const videoContainer =
  "relative w-full overflow-hidden rounded-xl border border-dashed border-border aspect-video bg-black/90 shadow-sm"

export const profileHeaderWrapper =
  "flex flex-col gap-6 border-b border-dashed border-border bg-linear-to-b from-slate-50/70 via-white to-white px-6 py-8 md:px-8 md:py-10"

export const makerHeader =
  "flex flex-col gap-5 border-b border-dashed border-border bg-linear-to-b from-indigo-50/40 via-white to-slate-50/30 px-6 py-6 sm:py-8 md:px-8 lg:flex-row lg:items-start lg:justify-between"

export const makerHeaderRow = "flex min-w-0 items-start gap-4 sm:gap-5"

export const makerName =
  "text-lg font-bold tracking-tight text-slate-900 sm:text-xl md:text-2xl"

export const submitSectionHeaderRequired =
  "flex flex-col gap-1 border-b border-dashed border-border bg-linear-to-r from-rose-100/60 via-amber-50/50 to-white px-6 py-6 md:px-8"

export const submitSectionHeaderOptional =
  "flex flex-col gap-1 border-b border-dashed border-border bg-linear-to-r from-emerald-100/50 via-teal-50/40 to-white px-6 py-6 md:px-8"

export const submitSectionHeaderDiscoverability =
  "flex flex-col gap-1 border-b border-dashed border-border bg-linear-to-r from-indigo-100/50 via-violet-50/40 to-white px-6 py-6 md:px-8"

// Matches the height of the submit form at each breakpoint.
export const submitFormPlaceholder =
  "min-h-[6800px] bg-slate-50/50 px-6 py-6 text-xs text-slate-600 md:min-h-[5000px] md:px-8"

export const submitTypeTab = (isActive: boolean) =>
  cn(
    "relative z-10 h-10 w-full text-xs font-semibold sm:text-sm",
    isActive
      ? "border-slate-300 bg-slate-100 font-bold text-slate-950"
      : "bg-white text-slate-600 hover:text-slate-900"
  )

export const submitTypeTabCorners = (isActive: boolean) =>
  cn(
    "pointer-events-none absolute -inset-1 z-0 transition-opacity",
    isActive ? "opacity-100" : "opacity-0 group-hover/tab:opacity-100"
  )

export const submitTypeTabCorner = (isActive: boolean, corner: string) =>
  cn(
    "absolute size-2 transition-colors",
    isActive ? "border-slate-800" : "border-slate-400",
    corner
  )

export const submitTypeTabsContainer =
  "w-full border-b border-dashed border-border bg-white px-6 py-5 md:px-8"

export const submitTypeTabsList =
  "grid h-auto w-full grid-cols-2 gap-2 rounded-xl border border-slate-200/90 bg-slate-100/70 p-1.5"

export const submitTypeTabTrigger =
  "flex flex-col items-center justify-center gap-1 rounded-lg py-2.5 px-2 sm:px-4 text-center transition-all cursor-pointer select-none"

export const submitTypeTabActive =
  "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80 font-semibold"

export const submitTypeTabInactive =
  "text-slate-500 hover:text-slate-800 hover:bg-white/50"

export const submitAiAutofillContainer =
  "flex flex-col gap-3 border-b border-dashed border-border bg-linear-to-r from-indigo-50/70 via-purple-50/30 to-white px-6 py-5 md:px-8"

export const submitSelectTrigger = "data-placeholder:text-slate-600"

export const submitAuthStatusBar =
  "flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-border bg-white px-6 py-4 md:px-8"

export const submitUrlConflictBanner =
  "flex flex-col gap-2 border border-dashed border-amber-400/90 bg-amber-50/60 p-3 text-xs text-amber-950 sm:flex-row sm:items-center sm:justify-between"

export const claimDialogContent =
  "w-[92vw] max-w-lg sm:max-w-lg rounded-none border border-dashed border-border bg-white p-6 font-sans shadow-xl"

export const claimConflictBox =
  "flex flex-col gap-2 border border-dashed border-border bg-slate-50/70 p-3.5 text-xs text-slate-700"

export const socialInputWrapper = "relative"

export const socialInputIconContainer =
  "pointer-events-none absolute top-2.5 left-3 flex size-4 items-center justify-center"

export const socialInputWithIcon = "pl-9"

export const submissionStatusBadge = (status?: string) => {
  switch (status?.toLowerCase()) {
    case "approved":
      return "border-emerald-200 bg-emerald-50 text-emerald-700"
    case "pending":
      return "border-amber-200 bg-amber-50 text-amber-700"
    case "rejected":
      return "border-rose-200 bg-rose-50 text-rose-700"
    default:
      return "border-slate-200 bg-slate-50 text-slate-700"
  }
}

export * from "@/utils/dashboard/styles"

export const launchPromoBadge =
  "inline-flex items-center gap-1 rounded-md border border-amber-300/80 bg-amber-100/60 px-2 py-0.5 text-[11px] font-semibold text-amber-900 shadow-2xs"

export const addedByLaunchNestsBadge =
  "inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100/70 px-2 py-0.5 text-[11px] font-semibold text-slate-700 shadow-2xs"

export const crawlerTrackCard =
  "relative flex flex-col justify-between overflow-hidden rounded-xl border border-dashed border-border bg-white p-6 transition-all hover:border-slate-400/80 shadow-2xs"

export const crawlerTrackHeader =
  "flex items-start justify-between gap-4 border-b border-dashed border-border pb-5"

export const crawlerTrackPerkItem =
  "flex items-start gap-2.5 text-xs leading-relaxed text-slate-600"

export const faqCategoryHeaders = {
  launching:
    "flex flex-col gap-1 border-b border-dashed border-border bg-linear-to-r from-rose-100/60 via-amber-50/50 to-white px-6 py-5 md:px-8",
  sponsorship:
    "flex flex-col gap-1 border-b border-dashed border-border bg-linear-to-r from-amber-100/60 via-orange-50/40 to-white px-6 py-5 md:px-8",
  seo: "flex flex-col gap-1 border-b border-dashed border-border bg-linear-to-r from-indigo-100/50 via-violet-50/40 to-white px-6 py-5 md:px-8",
  agents:
    "flex flex-col gap-1 border-b border-dashed border-border bg-linear-to-r from-emerald-100/50 via-teal-50/40 to-white px-6 py-5 md:px-8",
} as const

export const faqSectionTitle =
  "font-mono text-xs sm:text-sm font-bold tracking-wider text-slate-900 uppercase"

export const faqSectionSubtitle = "text-xs text-slate-500"

export const faqRowItem =
  "flex flex-col gap-2.5 border-b border-dashed border-border bg-white px-6 py-5.5 transition-colors hover:bg-slate-50/40 md:px-8"

export const faqRowHeader = "flex items-start gap-2.5"

export const faqRowIconBox =
  "flex size-5 shrink-0 items-center justify-center rounded-md border border-indigo-100/80 bg-indigo-50 text-indigo-600 mt-0.5"

export const faqRowQuestion =
  "text-xs sm:text-sm font-bold tracking-wide text-slate-900 uppercase leading-snug"

export const faqRowAnswer =
  "pl-7.5 max-w-4xl text-xs sm:text-sm leading-relaxed whitespace-pre-line text-slate-600"

export const termsCategoryHeaders = {
  core: "flex flex-col gap-1 border-b border-dashed border-border bg-linear-to-r from-blue-100/60 via-sky-50/40 to-white px-6 py-5 md:px-8",
  directory:
    "flex flex-col gap-1 border-b border-dashed border-border bg-linear-to-r from-amber-100/60 via-orange-50/40 to-white px-6 py-5 md:px-8",
  protocols:
    "flex flex-col gap-1 border-b border-dashed border-border bg-linear-to-r from-indigo-100/50 via-violet-50/40 to-white px-6 py-5 md:px-8",
  legal:
    "flex flex-col gap-1 border-b border-dashed border-border bg-linear-to-r from-emerald-100/50 via-teal-50/40 to-white px-6 py-5 md:px-8",
} as const

export const termsRowItem =
  "flex flex-col gap-2.5 border-b border-dashed border-border bg-white px-6 py-5.5 transition-colors hover:bg-slate-50/40 md:px-8"

export const termsRowHeader = "flex items-start gap-2.5"

export const termsRowIconBox =
  "flex size-5 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-700 mt-0.5"

export const termsRowTitle =
  "text-xs sm:text-sm font-bold tracking-wide text-slate-900 uppercase leading-snug"

export const termsRowBody =
  "pl-7.5 max-w-4xl text-xs sm:text-sm leading-relaxed whitespace-pre-line text-slate-600"

export const termsBulletList =
  "mt-2 list-inside list-disc space-y-1.5 pl-1 text-xs sm:text-sm text-slate-600 leading-relaxed"

export const activeSponsorCardBg = (tier?: Tier) =>
  cn(
    "group/sponsor relative overflow-hidden rounded-none border border-dashed p-4 transition-all hover:shadow-xs",
    tier === TIER.PREMIUM_PLUS
      ? "border-amber-300/90 bg-linear-to-br from-amber-50/70 via-white to-orange-50/50 hover:border-amber-400"
      : tier === TIER.PREMIUM
        ? "border-blue-300/90 bg-linear-to-br from-blue-50/70 via-white to-indigo-50/50 hover:border-blue-400"
        : "border-indigo-300/90 bg-linear-to-br from-indigo-50/70 via-white to-blue-50/50 hover:border-indigo-400"
  )

export const activeSponsorCard = activeSponsorCardBg()

export const adDurationSelectorWrapper = "grid grid-cols-1 gap-3 sm:grid-cols-2"

export const adDurationOption = (selected: boolean) =>
  cn(
    "relative flex cursor-pointer flex-col justify-between rounded-xl border p-4 text-left transition-all",
    selected
      ? "border-indigo-600 bg-indigo-50/50 shadow-xs ring-2 ring-indigo-500/20"
      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
  )

export const weekPickerGrid =
  "grid grid-cols-2 gap-2 sm:grid-cols-3 max-h-64 overflow-y-auto pr-1"

export const weekPickerSlot = (selected: boolean, disabled: boolean) =>
  cn(
    "relative flex cursor-pointer flex-col rounded-lg border p-2.5 text-left transition-all",
    disabled
      ? "cursor-not-allowed border-slate-100 bg-slate-50/50 opacity-50"
      : selected
        ? "border-indigo-600 bg-indigo-50/60 shadow-xs ring-1 ring-indigo-500/20"
        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
  )

export const promoBanner =
  "flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900"

export const promoBannerSuccess =
  "flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900"

export const launchWeekCard = (
  selected: boolean,
  disabled: boolean,
  isFull: boolean
) =>
  cn(
    "relative flex flex-col rounded-xl border p-3.5 text-left transition-all",
    disabled || isFull
      ? "cursor-not-allowed border-slate-200/60 bg-slate-50/70 opacity-60"
      : "cursor-pointer hover:border-slate-300 hover:shadow-xs",
    selected && !isFull
      ? "border-indigo-600 bg-indigo-50/50 shadow-xs ring-1 ring-indigo-500/30"
      : !disabled && !isFull && !selected
        ? "border-slate-200/80 bg-white"
        : ""
  )

export const launchWeekGrid =
  "grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-4"

export const noSubmissionsCard =
  "flex flex-col items-center gap-3 rounded-xl border border-dashed border-amber-300 bg-amber-50/50 p-6 text-center"

export const submissionSelectorItem = (selected: boolean) =>
  cn(
    "flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-all",
    selected
      ? "border-indigo-600 bg-indigo-50/60 ring-1 ring-indigo-500/20"
      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
  )

export const pricingPageWrapper =
  "flex w-full flex-col overflow-x-clip bg-white min-h-[calc(100vh-4rem)]"

export const pricingPageContainer =
  "mx-auto flex w-full max-w-7xl min-h-[calc(100vh-4rem)] min-w-0 flex-col bg-white sm:border-x border-dashed border-border"

export const pricingBreadcrumbNav =
  "flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-border bg-slate-50/40 px-4 py-2.5 text-xs font-medium text-slate-500 sm:px-6 md:px-8"

export const pricingSection = "border-b border-dashed border-border bg-white"

export const pricingSectionHeader =
  "flex flex-col gap-3 border-b border-dashed border-border bg-slate-50/50 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-6 md:px-8"

export const pricingSectionTitle =
  "text-xl font-extrabold text-slate-900 sm:text-2xl"

export const pricingSectionSubtitle = "mt-1 text-xs text-slate-500 sm:text-sm"

export const pricingSponsorshipGrid =
  "relative grid grid-cols-1 divide-y divide-dashed divide-border bg-white md:grid-cols-2 md:divide-y-0 md:divide-x"

export const pricingTiersGrid =
  "relative grid grid-cols-1 divide-y divide-dashed divide-border bg-white md:grid-cols-3 md:divide-y-0 md:divide-x"

export const pricingColumn =
  "group/col relative flex flex-col justify-between p-5 sm:p-6 md:p-8 transition-colors hover:bg-slate-50/30"

export const pricingPriceBox = "mt-4 flex items-baseline gap-2 rounded-lg p-3"

export const pricingFeatureList = "mt-4 space-y-2.5 text-xs text-slate-700"

export const pricingBonusBox =
  "mt-4 flex items-start gap-2 rounded-md border border-amber-200/80 bg-amber-50/60 p-2.5 text-[11px] text-amber-900"

export const cornerBracketTL =
  "absolute top-[-1px] left-[-1px] size-2.5 border-t-2 border-l-2 border-slate-900"

export const cornerBracketTR =
  "absolute top-[-1px] right-[-1px] size-2.5 border-t-2 border-r-2 border-slate-900"

export const cornerBracketBL =
  "absolute bottom-[-1px] left-[-1px] size-2.5 border-b-2 border-l-2 border-slate-900"

export const cornerBracketBR =
  "absolute right-[-1px] bottom-[-1px] size-2.5 border-r-2 border-b-2 border-slate-900"

export const sectionBottomCta =
  "flex items-center justify-center border-b border-dashed border-border bg-white px-6 py-4.5"

export const sectionCtaButton =
  "group flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"

export const sectionHeaderCtaButton =
  "group flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"

export const sidebarLaunchRow =
  "group relative flex items-center justify-between gap-3 overflow-hidden rounded-lg border p-2 transition-all cursor-pointer"

export const sidebarLaunchRowBorder = (tier: Tier) =>
  tier === TIER.PREMIUM_PLUS
    ? "border-amber-200/70 hover:border-amber-300"
    : tier === TIER.PREMIUM
      ? "border-blue-200/70 hover:border-blue-300"
      : "border-transparent hover:border-slate-200/80 hover:bg-slate-50"

export const sidebarLaunchVotes =
  "flex shrink-0 items-center gap-1 rounded-md border border-slate-200/80 bg-slate-50/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600 transition-colors group-hover:border-amber-300 group-hover:bg-amber-50 group-hover:text-amber-700"

export const itemTypeBadge = (kind: ItemKind) =>
  cn(
    "flex shrink-0 items-center rounded-none px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase transition-colors",
    kind === ITEM_KIND.TOOL
      ? "border-sky-200/80 bg-sky-50/80 text-sky-700 hover:bg-sky-100/80"
      : "border-violet-200/80 bg-violet-50/80 text-violet-700 hover:bg-violet-100/80"
  )

export const feedAdCard =
  "group relative -mt-px rounded-none bg-linear-to-r from-indigo-50/80 via-white to-violet-50/60 p-0"

export const feedAdPlaceholder =
  "-mt-px h-[89px] animate-pulse border-y border-dashed border-border bg-indigo-50/40 sm:h-[115px]"

export const feedAdRankLabel =
  "hidden w-6 shrink-0 text-center font-mono text-[10px] font-bold tracking-wider text-indigo-500 uppercase sm:block"

export const feedAdTitle =
  "flex min-w-0 items-center gap-1.5 text-sm font-bold text-slate-900 transition-colors sm:text-base"

export const feedAdText = "line-clamp-1 text-xs text-slate-500 sm:text-sm"

export const feedAdDetail =
  "mt-0.5 flex min-w-0 items-center gap-2 text-[11px] font-medium text-slate-500 sm:mt-1.5 sm:text-xs"

export const feedAdLabel =
  "shrink-0 bg-indigo-100/80 px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wide text-indigo-700 uppercase"

export const feedAdEmptyLogo =
  "flex items-center justify-center border-dashed border-indigo-300 bg-white font-light text-indigo-400"

export const feedAdButton =
  "h-8 max-w-28 shrink-0 rounded-none px-2.5 text-xs font-semibold sm:max-w-48 sm:px-4"

export const feedAdButtonPrimary =
  "bg-indigo-600 text-white hover:bg-indigo-700"

export const feedAdButtonOutline =
  "border-indigo-200 bg-white text-indigo-700 hover:border-indigo-300 hover:bg-indigo-50"

export const promotedBadge =
  "flex shrink-0 items-center rounded-none border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-slate-600 uppercase"

// On a phone the Promoted label and the type badge together leave no room for the name.
export const promotedRowTypeBadge = "hidden sm:flex"

export const commentSectionContainer =
  "border-b border-dashed border-border bg-white"

export const commentInputSection =
  "border-b border-dashed border-border bg-slate-50/25 px-6 py-6 md:px-8"

export const commentVoteInvite =
  "mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-border pt-4 text-xs text-slate-700"

export const commentRewardNote =
  "mt-4 border-t border-dashed border-border pt-4 text-xs leading-relaxed text-slate-700"

export const commentListContainer =
  "flex flex-col divide-y divide-dashed divide-border"

export const commentItemRow =
  "flex flex-col gap-2.5 px-6 py-5 transition-colors hover:bg-slate-50/40 md:px-8"

export const commentItemBody =
  "text-xs leading-relaxed text-slate-700 whitespace-pre-wrap"

export const commentItemTime = "text-[11px] text-slate-400 font-normal"

export const commentLoadMoreContainer =
  "flex items-center justify-center border-t border-dashed border-border p-4"

export const scheduleModalContainer =
  "w-[92vw] max-w-lg sm:max-w-lg max-h-[90dvh] overflow-y-auto border border-slate-200/90 shadow-2xl rounded-2xl p-6 font-sans"

export const weekPickerTrigger = "w-full bg-white data-[size=default]:h-10"

export const weekPickerOption =
  "flex w-full flex-col gap-0.5 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-4"

export const weekPickerNote = "text-slate-600"

export const weekPickerFullNote = "font-semibold text-indigo-700"

export const weekPickerError =
  "flex items-center justify-between gap-2 border border-dashed border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"

export const launchChoiceNote =
  "border-l border-dashed border-slate-400 pl-3 text-xs leading-relaxed text-slate-600"

export const freeBlockNote =
  "border-b border-dashed border-border px-6 py-4 text-xs leading-relaxed text-slate-700 md:px-8"

export const launchPackRow =
  "flex flex-col items-start gap-3 border-b border-dashed border-border bg-white px-6 py-4 text-xs leading-relaxed text-slate-700 sm:flex-row sm:items-center sm:justify-between md:px-8"

export const rewardHomeLine =
  "border-b border-dashed border-border bg-white px-6 py-3 text-xs leading-relaxed text-slate-600 md:px-8"

// Keeps a linked section clear of the sticky header.
export const anchorBelowHeader = "scroll-mt-16"

export const rewardStepGrid =
  "grid grid-cols-2 gap-px bg-white md:grid-cols-4"

export const rewardStepCell =
  "flex flex-col gap-1 border-b border-dashed border-border px-4 py-5 odd:border-r sm:px-6 md:border-r md:px-8 md:last:border-r-0"

export const rewardStepValue = "text-2xl font-extrabold text-slate-900"

export const rewardRulesBody = "px-4 py-5 sm:px-6 md:px-8"

export const launchPackDialogRow = "border-t border-b-0 px-0 pb-0 md:px-0"

export const launchOfferTitle = "text-sm font-bold text-slate-900"

export const freeReasonOption =
  "text-xs font-normal text-slate-700 cursor-pointer"

export const launchOfferText = "text-xs leading-relaxed text-slate-600"

export const embedModalContainer =
  "w-[94vw] max-w-[560px] sm:max-w-[560px] p-0 overflow-hidden border border-slate-200/90 shadow-2xl rounded-2xl bg-white font-sans flex flex-col max-h-[88vh]"

export const scheduleIconBox =
  "flex size-11 shrink-0 items-center justify-center rounded-xl bg-pink-50 text-pink-600 border border-pink-100"

export const badgeShieldIconBox =
  "flex size-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 border border-blue-100/90 shadow-2xs"

export const scheduleEntitySummaryBox =
  "flex items-center gap-3.5 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5"

export const badgePreviewContainer =
  "flex items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50/70 py-6 px-4 w-full overflow-hidden"

export const badgeNotice =
  "flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50/60 px-4 py-3 text-blue-900 sm:flex-row sm:items-center sm:justify-between"

export const badgeStyleOption = (isActive: boolean) =>
  cn(
    "rounded-md font-sans font-semibold",
    isActive
      ? "bg-white text-slate-900 shadow-2xs hover:bg-white"
      : "text-slate-500 hover:text-slate-800"
  )

export const badgeCodeContainer =
  "w-full min-w-0 max-w-full overflow-x-auto rounded-xl border border-slate-200/90 bg-slate-50/90 p-3 font-mono text-[11px] leading-relaxed text-slate-800 whitespace-pre"

export const badgePromptContainer =
  "w-full min-w-0 max-w-full max-h-28 overflow-y-auto overflow-x-auto rounded-xl border border-slate-200/90 bg-slate-50/90 p-3 font-mono text-[11px] leading-relaxed text-slate-800 whitespace-pre"

export const comparisonPageContainer =
  "w-full max-w-6xl mx-auto px-4 sm:px-6 md:px-8 py-8 sm:py-12 flex flex-col gap-12 sm:gap-16 min-w-0"

export const comparisonHeroWrapper =
  "flex flex-col gap-5 border-b border-dashed border-border pb-10 md:pb-12 text-center items-center"

export const comparisonCategoryPill =
  "inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-3 py-1 font-mono text-[11px] font-bold text-indigo-700 tracking-wider uppercase"

export const comparisonH1 =
  "text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl md:text-4xl max-w-3xl leading-tight break-words"

export const comparisonLeadParagraph =
  "max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base font-normal"

export const comparisonTrustBar =
  "flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-xs font-medium text-slate-500 pt-2 border-t border-dashed border-slate-200/80 w-full max-w-xl"

export const relatedResourceCard =
  "group relative flex flex-col gap-1.5 rounded-xl border border-dashed border-border bg-white p-4 shadow-2xs transition-all hover:border-slate-400 hover:shadow-xs"

export const techStackChipLink =
  "inline-flex items-center gap-2 rounded-lg border border-dashed border-border bg-slate-50/50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-all hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-900"

export const directoryInlineLink =
  "font-medium text-indigo-600 break-all hover:text-indigo-800 hover:underline"

export const directoryOutcomeTone = {
  positive: "border-emerald-200 bg-emerald-50 text-emerald-700",
  negative: "border-amber-200 bg-amber-50 text-amber-800",
  neutral: "border-slate-200 bg-slate-50 text-slate-600",
} as const

export const comparisonSectionTitle =
  "text-xl sm:text-2xl font-bold tracking-tight text-slate-900"

export const comparisonSectionSubtitle =
  "text-xs sm:text-sm text-slate-500 max-w-2xl leading-relaxed mt-1"

export const comparisonTableCard =
  "w-full overflow-hidden rounded-xl border border-dashed border-border bg-white shadow-2xs"

export const comparisonTable = "w-full block md:table caption-bottom text-xs"

export const comparisonTableHeader =
  "sr-only md:not-sr-only md:table-header-group"

export const comparisonTableHeaderRow =
  "border-b border-dashed border-border bg-slate-50/80"

export const comparisonTableBody =
  "block md:table-row-group divide-y divide-dashed divide-border md:divide-y-0"

export const comparisonTableRow =
  "block p-4 sm:p-5 transition-colors hover:bg-slate-50/40 md:table-row md:border-b md:border-dashed md:border-border md:p-0 md:hover:bg-slate-50/50"

export const comparisonDimensionCell =
  "block p-0 pb-3 whitespace-normal md:table-cell md:w-1/4 md:px-4 md:py-4 md:align-top md:pb-4"

export const comparisonCompetitorCell =
  "block p-0 pb-2.5 whitespace-normal md:table-cell md:w-3/8 md:px-4 md:py-4 md:align-top md:pb-4"

export const comparisonLaunchNestsCell =
  "block p-0 whitespace-normal md:table-cell md:w-3/8 md:bg-indigo-50/20 md:px-4 md:py-4 md:align-top"

export const comparisonCompetitorMobileCard =
  "rounded-lg border border-amber-200/70 bg-amber-50/35 p-3 md:rounded-none md:border-0 md:bg-transparent md:p-0"

export const comparisonLaunchNestsMobileCard =
  "rounded-lg border border-indigo-200/80 bg-indigo-50/50 p-3 md:rounded-none md:border-0 md:bg-transparent md:p-0"

export const comparisonProfileGrid =
  "relative grid grid-cols-1 divide-y divide-dashed divide-border border border-dashed border-border bg-white md:grid-cols-2 md:divide-y-0 md:divide-x"

export const comparisonProfileColumn =
  "group/col relative flex flex-col justify-between p-6 transition-colors hover:bg-slate-50/30 md:p-8"

export const comparisonDeepDiveContainer =
  "relative flex flex-col divide-y divide-dashed divide-border border border-dashed border-border bg-white"

export const comparisonDeepDiveRow =
  "group/col relative flex flex-col gap-6 p-6 transition-colors hover:bg-slate-50/20 md:p-8"

export const comparisonScenarioGrid =
  "relative grid grid-cols-1 divide-y divide-dashed divide-border border border-dashed border-border bg-white md:grid-cols-3 md:divide-y-0 md:divide-x"

export const comparisonScenarioColumn =
  "group/col relative flex flex-col justify-between p-6 transition-colors hover:bg-slate-50/30 md:p-8"

export const comparisonStepNumber =
  "flex size-7 shrink-0 items-center justify-center rounded-full bg-slate-900 font-mono text-xs font-bold text-white shadow-2xs"

export const comparisonInlineLink =
  "inline-flex items-center gap-1 font-mono text-xs font-semibold text-slate-500 transition-colors hover:text-slate-900"

export const comparisonCtaCard =
  "relative overflow-hidden rounded-2xl border border-dashed border-border bg-linear-to-b from-slate-50/80 via-white to-indigo-50/20 p-8 sm:p-12 text-center flex flex-col items-center gap-5 shadow-xs"

export const uploaderDropzoneBase =
  "relative flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center transition-all hover:border-slate-400 hover:bg-slate-50/60 cursor-pointer shadow-2xs"

export const uploaderDropzoneActive =
  "border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-500/20"

export const uploaderThumbnailCard =
  "group relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs transition-all hover:border-slate-300 hover:shadow-xs"

export const uploaderAspectNotice =
  "inline-flex items-center gap-1.5 rounded-md border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600"

export const sidebarFeedbackCard =
  "group relative flex w-full cursor-pointer items-center justify-between border border-dashed border-border bg-white px-3.5 py-3 text-left transition-all hover:border-slate-400 hover:bg-slate-50/70"

export const feedbackTypeButton = (isSelected: boolean) =>
  cn(
    "flex items-center gap-1.5 rounded-none border px-2.5 py-1.5 text-xs font-semibold transition-all",
    isSelected
      ? "border-slate-900 bg-slate-900 text-white shadow-2xs"
      : "border-dashed border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
  )

export const categoryFaqHeaderBg = (theme: "indigo" | "violet" = "indigo") =>
  theme === "indigo"
    ? "bg-linear-to-r from-indigo-100/60 via-blue-50/40 to-white"
    : "bg-linear-to-r from-violet-100/60 via-purple-50/40 to-white"

export const directoryTelemetryBar =
  "flex w-full items-center justify-between border-b border-dashed border-border bg-slate-50/60 px-6 py-2.5 md:px-8 text-xs text-slate-600"

export const upgradeModalContainer =
  "w-[94vw] max-w-[540px] sm:max-w-[540px] p-0 overflow-hidden border border-slate-200/90 shadow-2xl rounded-2xl bg-white font-sans flex flex-col max-h-[88vh]"

export const upgradeListingCard = (selected: boolean, disabled: boolean) =>
  cn(
    "relative flex h-auto w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left whitespace-normal transition-all",
    selected
      ? "border-blue-600 bg-blue-50/50 shadow-xs ring-1 ring-blue-600/30"
      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50",
    disabled
      ? "pointer-events-none cursor-not-allowed border-slate-100 bg-slate-50 opacity-50"
      : "cursor-pointer"
  )

export const lockedSectionBanner =
  "relative flex flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-amber-300/80 bg-linear-to-b from-amber-50/50 via-white to-amber-50/30 p-6 text-center shadow-2xs"

export const submitSectionHeaderTier =
  "flex flex-col gap-3 border-b border-dashed border-border bg-linear-to-r from-blue-100/60 via-indigo-50/40 to-white px-6 py-6 sm:flex-row sm:items-center sm:justify-between md:px-8"

export const submitTierFullWidthGrid =
  "relative grid grid-cols-1 gap-0 divide-y divide-dashed divide-border bg-white md:grid-cols-3 md:divide-y-0 md:divide-x border-b border-dashed border-border"

export const submitTierDialogGrid = "grid grid-cols-1 gap-2.5"

const TIER_SELECTED_SURFACE: Record<Tier, string> = {
  [TIER.FREE]: "bg-linear-to-b from-slate-100/70 via-slate-50/40 to-white",
  [TIER.PREMIUM]: "bg-linear-to-b from-blue-50/50 via-blue-50/20 to-white",
  [TIER.PREMIUM_PLUS]:
    "bg-linear-to-b from-amber-50/50 via-amber-50/20 to-white",
}

const TIER_SELECTED_BORDER: Record<Tier, string> = {
  [TIER.FREE]: "border-slate-400 ring-2 ring-slate-300/40",
  [TIER.PREMIUM]: "border-blue-500 ring-2 ring-blue-500/20",
  [TIER.PREMIUM_PLUS]: "border-amber-500 ring-2 ring-amber-500/20",
}

export const submitTierFullWidthColumn = (isSelected: boolean, tier: Tier) =>
  cn(
    "group relative flex cursor-pointer flex-col p-6 transition-colors md:p-8",
    isSelected ? TIER_SELECTED_SURFACE[tier] : "bg-white hover:bg-slate-50/50"
  )

export const submitTierDialogCard = (isSelected: boolean, tier: Tier) =>
  cn(
    "relative flex cursor-pointer flex-col gap-2 rounded-xl border p-3.5 text-left transition-colors",
    isSelected
      ? cn(TIER_SELECTED_SURFACE[tier], TIER_SELECTED_BORDER[tier])
      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
  )

export const tierAccentText: Record<Tier, string> = {
  [TIER.FREE]: "text-slate-900",
  [TIER.PREMIUM]: "text-blue-950",
  [TIER.PREMIUM_PLUS]: "text-amber-950",
}

export const tierHighlightDot: Record<Tier, string> = {
  [TIER.FREE]: "mt-1.5 size-1 shrink-0 rounded-full bg-slate-500",
  [TIER.PREMIUM]: "mt-1.5 size-1 shrink-0 rounded-full bg-blue-600",
  [TIER.PREMIUM_PLUS]: "mt-1.5 size-1 shrink-0 rounded-full bg-amber-600",
}

export const tierLaunchDate = "text-xs font-bold text-slate-900"

export const submitTierDisabled = "cursor-not-allowed opacity-60"

export const submitTierGrid = "grid grid-cols-1 gap-3 sm:grid-cols-3"

export const submitPricingSection =
  "flex flex-col gap-4 border-b border-dashed border-border bg-slate-50/40 px-6 py-6 md:px-8"

export const submitPricingHeader =
  "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"

export const submitCompactTierGrid = "grid grid-cols-1 gap-4 sm:grid-cols-2"

export const submitCompactTierCard = (isSelected: boolean, tier: Tier) =>
  cn(
    "relative flex cursor-pointer flex-col justify-between rounded-xl border p-4 text-left shadow-2xs transition-all sm:p-5",
    isSelected
      ? tier === TIER.PREMIUM_PLUS
        ? "border-amber-400 bg-linear-to-b from-amber-50/60 via-white to-amber-50/30 shadow-xs ring-2 ring-amber-500/30"
        : "border-blue-400 bg-linear-to-b from-blue-50/60 via-white to-blue-50/30 shadow-xs ring-2 ring-blue-500/30"
      : "border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/50"
  )

export const submitTierCard = (isSelected: boolean) =>
  cn(
    "relative flex cursor-pointer flex-col justify-between rounded-xl border p-4 text-left transition-all",
    isSelected
      ? "border-blue-600 bg-blue-50/40 shadow-xs ring-1 ring-blue-600/30"
      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50"
  )

export const emptyStateBox =
  "border-b border-dashed border-border bg-white py-12 text-center"

export const launchWeekNavLink =
  "inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition-colors hover:text-slate-900"

export const launchArchiveWeekLink =
  "flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"

export const sectionFooterLink =
  "border-b border-dashed border-border bg-white px-6 py-4 text-center text-xs font-semibold text-slate-600 transition-colors hover:text-slate-900"

export const sidebarTaglineCard =
  "rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800"

export const launchWeekNavWrapper =
  "relative flex h-9 w-full items-stretch border-b border-dashed border-border bg-white sm:h-10"

export const launchWeekNavScroll =
  "flex flex-1 items-stretch divide-x divide-border overflow-x-auto scrollbar-none"

export const launchWeekActivePill =
  "flex h-full flex-1 min-w-[85px] shrink-0 items-center justify-center rounded-none bg-primary px-3 text-center text-xs font-semibold text-primary-foreground select-none transition-colors hover:bg-primary/90 sm:min-w-[100px] sm:text-sm whitespace-nowrap"

export const launchWeekAvailableLink =
  "flex h-full flex-1 min-w-[85px] shrink-0 items-center justify-center rounded-none bg-white px-3 text-center text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950 sm:min-w-[100px] sm:text-sm whitespace-nowrap"

export const launchWeekDisabledItem =
  "flex h-full flex-1 min-w-[85px] shrink-0 cursor-not-allowed items-center justify-center rounded-none bg-slate-50/70 px-3 text-center text-xs font-medium text-slate-400 select-none sm:min-w-[100px] sm:text-sm whitespace-nowrap"

export const launchWeekArrowBtnLeft =
  "flex h-full w-9 shrink-0 items-center justify-center rounded-none border-r border-border bg-white p-0 text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 sm:w-10"

export const launchWeekArrowBtnRight =
  "flex h-full w-9 shrink-0 items-center justify-center rounded-none border-l border-border bg-white p-0 text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 sm:w-10"

export const launchWeekArrowDisabledLeft =
  "flex h-full w-9 shrink-0 cursor-not-allowed items-center justify-center rounded-none border-r border-border bg-slate-50/50 p-0 text-slate-300 select-none pointer-events-none sm:w-10"

export const launchWeekArrowDisabledRight =
  "flex h-full w-9 shrink-0 cursor-not-allowed items-center justify-center rounded-none border-l border-border bg-slate-50/50 p-0 text-slate-300 select-none pointer-events-none sm:w-10"

// Dashed layout system: sections and grids are separated by dashed rules, not cards. Wrap a framed
// grid in <CornerBrackets /> where it is the focal block of a section.
export const dashedGrid2 =
  "relative grid grid-cols-1 divide-y divide-dashed divide-border border border-dashed border-border bg-white md:grid-cols-2 md:divide-x md:divide-y-0"

export const dashedGrid3 =
  "relative grid grid-cols-1 divide-y divide-dashed divide-border border border-dashed border-border bg-white md:grid-cols-3 md:divide-x md:divide-y-0"

export const dashedGridCell = "relative flex flex-col gap-3 p-5 md:p-6"

export const dashedCellTitle =
  "border-b border-dashed border-border pb-3 text-sm font-bold text-slate-900"

export const dashedFrame =
  "relative flex flex-col divide-y divide-dashed divide-border border border-dashed border-border bg-white"

export const dashedFrameRow = "flex flex-col gap-1.5 p-5 sm:p-6"

export const monoLabel =
  "font-mono text-[11px] font-bold tracking-wider text-slate-500 uppercase"

export const bulletList =
  "flex flex-col gap-2 text-xs leading-relaxed text-slate-600 sm:text-sm"

export const bulletItem = "flex items-start gap-2.5"

export const bulletDot = "mt-1.5 size-1.5 shrink-0 rounded-full bg-slate-900"

// Link grid for full-width pages: every cell draws its right and bottom rule, the frame the top and left.
export const dashedLinkGrid =
  "relative grid grid-cols-1 border-t border-l border-dashed border-border bg-white sm:grid-cols-2"

export const dashedLinkGridItem =
  "group flex h-full flex-col gap-1.5 border-r border-b border-dashed border-border p-5 transition-colors hover:bg-slate-50/60"

// Link rows for pages inside the sidebar layout, which already frames the content column.
export const dashedRowGrid = "grid grid-cols-1 md:grid-cols-2"

export const dashedRowCell = "border-dashed border-border md:odd:border-r"

export const dashedRowItem =
  "group flex h-full flex-col gap-1 border-b border-dashed border-border px-6 py-4 transition-colors hover:bg-slate-50/60 md:px-8"

export const dashedLinkTitle =
  "text-sm font-bold text-slate-900 transition-colors group-hover:text-indigo-600"

export const dashedLinkMeta =
  "line-clamp-2 text-xs leading-relaxed text-slate-500"

export const categoryRow =
  "flex h-full flex-col gap-1.5 border-b border-dashed border-border px-6 py-4 md:px-8"

export const mainCategoryLink =
  "text-sm font-bold text-slate-900 transition-colors hover:text-indigo-600"

export const categoryCountRow = "flex flex-wrap items-center gap-x-4 gap-y-1"

export const categoryCountLink =
  "text-xs text-slate-600 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-indigo-600 hover:decoration-indigo-600"

export const pageSectionBody =
  "flex flex-col gap-3 border-b border-dashed border-border px-6 py-6 md:px-8"

export const pageRow =
  "flex flex-col gap-1.5 border-b border-dashed border-border px-6 py-5 md:px-8"

export const pageRowTitle = "text-sm font-bold text-slate-900"

export const pageRowText = "text-xs leading-relaxed text-slate-600"

export const pageHeaderMeta =
  "flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600"

export const statGrid =
  "grid grid-cols-2 border-b border-dashed border-border md:grid-cols-4"

export const statCell =
  "flex flex-col gap-1 border-dashed border-border px-6 py-4 odd:border-r nth-[n+3]:border-t md:border-r md:px-8 md:last:border-r-0 md:nth-[n+3]:border-t-0"

export const statValue = "text-lg font-bold text-slate-900"

export const factRow =
  "grid grid-cols-1 gap-1 border-b border-dashed border-border px-6 py-4 text-xs leading-relaxed sm:grid-cols-[12rem_1fr] sm:gap-4 sm:text-sm md:px-8"

export const textRowLink = "hover:text-indigo-600 hover:underline"

export const inlineCode =
  "bg-slate-100 px-1 py-0.5 font-mono text-xs text-slate-800"

export const dashedTable =
  "min-w-[640px] border-b border-dashed border-border text-left"

export const dashedTableWide = "min-w-[880px]"

export const dashedTableRow =
  "border-b border-dashed border-border hover:bg-slate-50/50"

export const dashedTableHead =
  "px-3 py-3 font-mono text-[11px] font-bold tracking-wider whitespace-normal text-slate-500 uppercase first:pl-6 last:pr-6 md:first:pl-8 md:last:pr-8"

export const dashedTableCell =
  "px-3 py-3.5 align-top text-xs leading-relaxed whitespace-normal text-slate-600 first:pl-6 last:pr-6 md:first:pl-8 md:last:pr-8"

export const dashedTableHighlight =
  "bg-indigo-50/30 font-semibold text-slate-900"

export const emptyListNotice =
  "border-b border-dashed border-border px-6 py-16 text-center text-xs text-slate-500"

export const emptyListCta =
  "flex flex-col items-center gap-3 border-b border-dashed border-border px-6 py-16 text-center"

export const toolSummaryRow =
  "flex flex-col gap-3 border-b border-dashed border-border bg-white px-6 py-4 sm:flex-row sm:items-center sm:justify-between md:px-8"

export const compareLinkList = "flex flex-wrap gap-2"

export const compareLinkPill =
  "border border-dashed border-border bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-900"

export const compareLinkPillActive =
  "border-slate-900 font-semibold text-slate-900"

export const inlineTextLink = "font-semibold text-indigo-600 hover:underline"

export const launchWeekInfoRow =
  "flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-dashed border-border bg-white px-6 py-2.5 text-xs text-slate-600 md:px-8"

export const launchWeekInfoLinks =
  "flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5"

export const launchWeekWinnerItem = "flex min-w-0 items-center gap-1.5"

export const smallTextLink =
  "text-xs font-semibold text-indigo-600 hover:underline"

export const tableActionLink = cn(smallTextLink, "whitespace-nowrap")

export const ctaButton =
  "h-auto min-h-8 max-w-full shrink py-1.5 whitespace-normal"

export const freeToolWidget =
  "flex flex-col gap-4 border-b border-dashed border-border bg-slate-50/40 px-6 py-6 md:px-8"

export const freeToolForm =
  "flex max-w-2xl flex-col gap-2 sm:flex-row sm:items-center"

export const freeToolResult =
  "relative flex max-w-2xl flex-col gap-1 border border-dashed border-border bg-white p-5"

export const freeToolScore = "text-4xl font-black tracking-tight text-slate-900"

export const mutedText = "text-xs text-slate-500"

export const freeToolStatusBadge = {
  pass: "border-emerald-200 bg-emerald-50 text-emerald-700",
  warn: "border-amber-200 bg-amber-50 text-amber-700",
  fail: "border-rose-200 bg-rose-50 text-rose-700",
} as const

export const freeToolStepList =
  "flex max-w-3xl list-decimal flex-col gap-2 pl-5 text-sm leading-relaxed text-slate-600"

export const freeToolError = "text-sm font-medium text-rose-600"

// Rendered markdown (blog posts, guides). No typography plugin, so element styles are spelled out here.
export const markdownArticle =
  "prose prose-slate max-w-none space-y-5 text-sm leading-relaxed text-slate-700 sm:text-base [&_a]:font-medium [&_a]:text-indigo-600 [&_a]:underline hover:[&_a]:text-indigo-800 [&_blockquote]:border-l-4 [&_blockquote]:border-indigo-500 [&_blockquote]:pl-4 [&_blockquote]:text-slate-600 [&_blockquote]:italic [&_code]:font-mono [&_code]:text-xs sm:[&_code]:text-sm [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-5 [&_p]:leading-7 [&_pre]:overflow-x-auto [&_pre]:bg-slate-900 [&_pre]:p-4 [&_pre]:text-slate-100 [&_table]:w-full [&_table]:border-collapse [&_table]:text-sm [&_td]:border [&_td]:border-dashed [&_td]:border-border [&_td]:px-3 [&_td]:py-2 [&_th]:border [&_th]:border-dashed [&_th]:border-border [&_th]:bg-slate-50 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5"

export const markdownHeading =
  "group mt-8 mb-4 flex scroll-mt-24 items-center justify-between border-b border-dashed border-border/60 pb-2 font-bold text-slate-900"

export const markdownHeadingAnchor =
  "ml-2 text-sm font-normal text-slate-300 opacity-0 transition-opacity group-hover:opacity-100 hover:text-slate-500"

export const quickAnswerBlock =
  "mt-2 flex max-w-2xl flex-col gap-1 border-l-2 border-dashed border-slate-300 pl-3"

export const quickAnswerText = "text-sm leading-relaxed text-slate-700"

export const freeToolReport = "flex max-w-2xl flex-col gap-4"

export const freeToolCheckTitle = "text-sm font-bold text-slate-900"

export const freeToolCheckDetail =
  "text-xs break-words text-slate-600 sm:text-sm"

export const freeToolPanelHeader =
  "flex flex-wrap items-center justify-between gap-2 px-5 py-3 sm:px-6"

export const freeToolCodeBlock =
  "max-h-112 overflow-auto border border-dashed border-border bg-slate-50/60 p-4 font-mono text-xs leading-relaxed whitespace-pre text-slate-800"

export const freeToolCtaRow =
  "flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"

export const reviewNotePointList = "flex list-none flex-col gap-1 pl-0"

export const reviewNotePointItem =
  "relative pl-4 leading-relaxed whitespace-pre-wrap before:absolute before:left-0 before:content-['—']"

export const upcomingSlotHeadline =
  "text-xl font-bold tracking-tight text-slate-900"

export const upcomingSlotRemainingText =
  "font-mono text-xs font-bold tracking-wide text-slate-700"

export const upcomingSlotRow =
  "flex items-center justify-between gap-3 border-b border-dashed border-border py-2 last:border-b-0 last:pb-0 first:pt-0 text-xs"

export const upcomingWeekNavStrip =
  "flex flex-wrap items-center gap-2 border-b border-dashed border-border bg-slate-50/40 px-6 py-3 md:px-8"

export const upcomingWeekAnchorChip =
  "inline-flex items-center gap-1.5 border border-dashed border-border bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-950"

export const upcomingWeekSectionHeader =
  "scroll-mt-20 flex flex-col gap-1.5 border-b border-dashed border-border bg-slate-50/50 px-6 py-4 sm:flex-row sm:items-center sm:justify-between md:px-8"

export const upcomingWeekSectionTitle =
  "text-base font-bold tracking-tight text-slate-900"

export const upcomingListingLink =
  "font-semibold text-slate-900 transition-colors hover:text-indigo-600 hover:underline"

export const upcomingScheduledBanner =
  "border-b border-dashed border-amber-300 bg-amber-50/60 px-6 py-3 text-xs text-amber-950 md:px-8 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between"

export const upcomingBadge =
  "shrink-0 border-amber-300 bg-amber-50 px-1 py-0 text-[10px] text-amber-800"

export const upcomingMatchRow =
  "flex flex-wrap items-center gap-3 border-b border-dashed border-border bg-white px-6 py-3 md:px-8"

export const comparisonCalloutBanner =
  "relative w-full max-w-3xl border border-dashed border-border bg-slate-50/60 px-4 py-3 text-left text-xs leading-relaxed text-slate-700 sm:px-5 sm:text-sm"

export const comparisonTopLinkBar =
  "inline-flex flex-wrap items-center justify-center gap-2 border border-dashed border-border bg-slate-50/60 px-4 py-2 text-xs text-slate-600"
