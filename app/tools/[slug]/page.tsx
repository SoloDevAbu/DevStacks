import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import {
  ChevronRight,
  ArrowLeft,
  Layers,
  Package,
  PlusCircle,
  Sparkles,
  Info,
  Image as ImageIcon,
  Video,
  Target,
  Sliders,
  DollarSign,
  Hammer,
  FolderGit2,
  Globe,
  Laptop,
  HelpCircle,
  Scale,
} from "lucide-react"
import { resolveTool, getProductsBuiltWithTool } from "@/lib/tools/resolve-tool"
import { hasLaunched } from "@/lib/catalog/visibility"
import { getISOWeekRange } from "@/utils/iso-weeks"
import { ScheduledLaunchBanner } from "@/components/shared/scheduled-launch-banner"
import { getRelatedTools } from "@/db/queries/tools/get"
import { getToolFaqs } from "@/db/queries/faqs/get-faqs"
import { MakerDetailSection } from "@/components/shared/maker-detail-section"
import { RelatedToolsSection } from "@/components/tools/related-tools-section"
import { SITE_CONFIG } from "@/constants/site"
import { ROUTES } from "@/constants/routes"
import { isAlternativesIndexable, isBuiltWithIndexable } from "@/utils/indexing"
import { isToolOpenSource } from "@/utils/alternatives"
import {
  buildToolQuickAnswer,
  mergeToolFaqs,
} from "@/utils/tools/derived-faqs"
import { getCuratedAlternatives } from "@/constants/alternatives"
import { ToolComparisonLinks } from "@/components/shared/tool-comparison-links"
import { getSocialCardImage } from "@/lib/seo/social-image"
import { formatGeoMetaTags } from "@/utils/country"
import { AI_PROVIDERS } from "@/constants/ai-providers"
import { AI_PROMPTS } from "@/lib/prompts"
import { PLATFORMS } from "@/constants/platforms"
import { EntitySocialLinks } from "@/components/shared/entity-social-links"
import { getToolStaticParams } from "@/lib/catalog/static-params"
import {
  toolSchema,
  breadcrumbSchema,
  faqSchema,
  itemListSchema,
  buildEntityGraph,
  safeJsonLd,
} from "@/lib/seo/schema"
import {
  canonicalWithMarkdown,
  firstText,
  formatIsFreeToolTitle,
  formatTitle,
  formatToolTitle,
  formatMetaDescription,
} from "@/utils/seo"
import { IS_FREE_TITLE_TOOL_SLUGS, TOOL_METADATA_OVERRIDES } from "@/constants/seo"
import { ProductLogo } from "@/components/shared/product-logo"
import {
  getCategoryPath,
  getFaviconUrl,
  getLinkRel,
  getOutboundUrl,
  NOFOLLOW_LINK_REL,
  toAbsoluteUrl,
} from "@/utils/urls"
import { LaunchWeekSpecRow } from "@/components/shared/launch-week-spec-row"
import { VerifiedBadge } from "@/components/shared/verified-badge"
import { LaunchBadge } from "@/components/shared/launch-badge"
import { ProductCard } from "@/components/shared/product-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ToolActionButtons } from "@/components/tools/tool-action-buttons"
import { HoverOutline } from "@/components/shared/hover-outline"
import { DetailSectionHeader } from "@/components/shared/detail-section-header"
import { LaunchProfileSection } from "@/components/shared/launch-profile-section"
import { getLiveBlogForItem } from "@/db/queries/blogs"
import { ScreenshotsCarousel } from "@/components/shared/screenshots-carousel"
import { CommentsSection } from "@/components/shared/comments-section"
import { GaItemViewTracker } from "@/components/shared/ga-item-view-tracker"
import { cn } from "@/lib/utils"
import {
  pricingBadgeColor,
  sectionContentBox,
  specContainer,
  specRow,
  specRowHeader,
  specBadge,
  specRowTitle,
  specRowValue,
  specPlatformBadge,
  toolDeepDiveContainer,
  deepDiveItem,
  deepDiveItemHeader,
  deepDiveItemTitle,
  deepDiveItemText,
  faqContainer,
  faqItem,
  faqQuestionHeader,
  faqQuestionText,
  faqAnswerText,
  footerAiButton,
  detailSectionText,
  monoLabel,
  quickAnswerBlock,
  quickAnswerText,
  inlineTextLink,
  smallTextLink,
} from "@/utils/styles"
import type { Tier, Pricing } from "@/constants/plans"

interface ToolPageProps {
  params: Promise<{ slug: string }>
}

export const revalidate = 604800

export const generateStaticParams = getToolStaticParams

export const generateMetadata = async ({
  params,
}: ToolPageProps): Promise<Metadata> => {
  const { slug } = await params
  const tool = await resolveTool(slug)

  if (!tool) {
    return {
      title: "Tool Not Found",
      description: "The requested developer tool could not be found.",
      robots: {
        index: false,
        follow: false,
      },
    }
  }

  const metadataOverride = TOOL_METADATA_OVERRIDES[tool.slug]
  const usesIsFreeTitle = IS_FREE_TITLE_TOOL_SLUGS.has(tool.slug)
  const usesAbsoluteTitle = Boolean(metadataOverride) || usesIsFreeTitle
  const title = metadataOverride
    ? metadataOverride.title
    : usesIsFreeTitle
      ? formatIsFreeToolTitle(tool.name)
      : tool.metaTitle
        ? formatTitle(tool.metaTitle)
        : formatToolTitle(tool.name, tool.tagline)
  const description = metadataOverride
    ? formatMetaDescription(metadataOverride.description, 155)
    : formatMetaDescription(
        firstText(
          tool.metaDescription,
          tool.description,
          tool.tagline,
          `Explore ${tool.name} on ${SITE_CONFIG.name}. Verified developer tool listing with features, pricing, and developer builds.`
        ),
        155
      )
  const canonicalUrl = `${SITE_CONFIG.url}/tools/${tool.slug}`
  const keywords = tool.keywords
    ? tool.keywords.split(",").map((k) => k.trim())
    : [
        tool.name,
        ...(tool.tags ?? []),
        "developer tool",
        "verified developer launch",
        "API",
        "infrastructure",
        SITE_CONFIG.name,
      ]

  const socialImage = getSocialCardImage(tool.logoUrl, tool.images)
  const geoTags = formatGeoMetaTags(tool.submitterCountry, tool.submitterState)
  const socialTitle = usesAbsoluteTitle ? title : `${title} | ${SITE_CONFIG.name}`

  return {
    title: usesAbsoluteTitle ? { absolute: title } : title,
    description,
    keywords,
    alternates: canonicalWithMarkdown(canonicalUrl),
    ...(Object.keys(geoTags).length > 0 ? { other: geoTags } : {}),
    openGraph: {
      title: socialTitle,
      description,
      url: canonicalUrl,
      siteName: SITE_CONFIG.name,
      type: "website",
      images: [
        {
          url: socialImage,
          width: 1200,
          height: 630,
          alt: `${tool.name} on ${SITE_CONFIG.name}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [socialImage],
    },
  }
}

const ToolDetailPage = async ({ params }: ToolPageProps) => {
  const { slug } = await params
  const tool = await resolveTool(slug)

  if (!tool) {
    notFound()
  }

  const [builtWithProducts, relatedTools, customFaqs, launchProfile] =
    await Promise.all([
      getProductsBuiltWithTool(tool.slug, tool.name, 10),
      tool.categoryId ? getRelatedTools(tool.categoryId, tool.id, 4) : [],
      getToolFaqs(tool.id),
      getLiveBlogForItem("tool", tool.id),
    ])

  const hasAlternativesPage = isAlternativesIndexable(tool.slug)
  const hasBuiltWithPage = isBuiltWithIndexable(builtWithProducts.length)
  const categoryPath = getCategoryPath("tool", tool.categorySlug)
  const outboundRel = getLinkRel(tool.tier, tool.badgeVerified)
  const isFutureLaunch = !hasLaunched({
    launchYear: tool.launchYear,
    launchWeek: tool.launchWeek,
  })
  const releaseDate =
    isFutureLaunch && tool.launchYear && tool.launchWeek
      ? getISOWeekRange(tool.launchYear, tool.launchWeek).startDate.toISOString()
      : undefined

  const siteUrl = SITE_CONFIG.url
  const toolUrl = `${siteUrl}/tools/${tool.slug}`

  const prodJsonLd = toolSchema({
    name: tool.name,
    description: tool.description,
    url: toolUrl,
    slug: tool.slug,
    logoUrl: tool.logoUrl,
    keywords: tool.keywords,
    pricing: tool.pricing,
    tier: tool.tier,
    asoCategory: tool.asoCategory,
    category: tool.category,
    platforms: tool.platforms,
    upvotesCount: tool.upvotesCount,
    createdAt: tool.createdAt,
    updatedAt: tool.updatedAt,
    releaseDate,
    targetAudience: tool.targetAudience,
    problemStatement: tool.problemStatement,
    solution: tool.solution,
    uniqueValue: tool.uniqueValue,
    githubUrl: tool.githubUrl,
    twitterUrl: tool.twitterUrl,
    linkedinUrl: tool.linkedinUrl,
    discordUrl: tool.discordUrl,
    websiteUrl: tool.websiteUrl,
    countryOfOrigin: tool.submitterCountry,
    spatialCoverage: tool.geoTarget,
    author: tool.submitterName
      ? {
          name: tool.submitterName,
          url: tool.submitterUsername
            ? `${siteUrl}/makers/${tool.submitterUsername}`
            : undefined,
          country: tool.submitterCountry,
        }
      : undefined,
    screenshots: tool.images,
  })

  const breadcrumbJsonLd = breadcrumbSchema([
    { name: "Home", url: siteUrl },
    { name: "Tools", url: `${siteUrl}/tools` },
    ...(tool.category
      ? [
          {
            name: tool.category,
            url: toAbsoluteUrl(categoryPath),
          },
        ]
      : []),
    { name: tool.name, url: toolUrl },
  ])

  const alternativeNames = (
    getCuratedAlternatives(tool.slug)?.alternatives ?? relatedTools
  ).map(({ name }) => name)
  const quickAnswer = buildToolQuickAnswer({
    slug: tool.slug,
    name: tool.name,
    pricing: tool.pricing,
    alternativeNames,
  })

  const makerFaqs = customFaqs.map((f) => ({
    id: f.id,
    question: f.question,
    answer: f.answer,
  }))
  const toolFaqs = mergeToolFaqs({
    makerFaqs,
    derivedInput: {
      name: tool.name,
      pricing: tool.pricing,
      isOpenSource: isToolOpenSource(tool),
      githubUrl: tool.githubUrl,
      slug: tool.slug,
      alternativeNames,
      hasAlternativesPage,
      builtWithNames: builtWithProducts.map(({ name }) => name),
      hasBuiltWithPage,
    },
  })

  const aiPrompt = AI_PROMPTS.tool(
    tool.name,
    tool.tagline,
    tool.aiContext || tool.description,
    toolUrl,
    `${toolUrl}.md`
  )

  const builtWithJsonLd =
    builtWithProducts.length > 0
      ? itemListSchema(
          builtWithProducts.map((p) => ({
            name: p.name,
            url: `${siteUrl}${ROUTES.PRODUCT(p.slug)}`,
            description: p.tagline,
          }))
        )
      : null

  const entitySchemas = [
    prodJsonLd,
    breadcrumbJsonLd,
    builtWithJsonLd,
    toolFaqs.length > 0 ? faqSchema(toolFaqs, `${toolUrl}#faq`) : null,
  ].filter(Boolean) as Record<string, unknown>[]
  const unifiedJsonLd = buildEntityGraph(entitySchemas)

  const hasSocialLinks = Boolean(
    tool.websiteUrl ||
    tool.githubUrl ||
    tool.twitterUrl ||
    tool.linkedinUrl ||
    tool.discordUrl ||
    tool.appStoreUrl ||
    tool.playStoreUrl ||
    tool.chromeExtensionUrl
  )

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(unifiedJsonLd) }}
      />

      {!isFutureLaunch && (
        <GaItemViewTracker
          itemId={tool.id}
          itemName={tool.name}
          itemCategory={tool.category}
          itemType="tool"
          slug={tool.slug}
          tier={tool.tier}
        />
      )}

      <article className="relative flex min-h-full flex-col bg-white">
        {/* Top Breadcrumbs */}
        <nav
          aria-label="Breadcrumb"
          className="border-b border-dashed border-border bg-white px-6 py-3 text-xs font-medium text-slate-500 md:px-8"
        >
          <ol className="flex flex-wrap items-center gap-2">
            <li className="flex items-center gap-1">
              <Link
                href={ROUTES.HOME}
                className="flex items-center gap-1 hover:text-slate-900"
              >
                <ArrowLeft className="size-3" />
                Home
              </Link>
            </li>
            <li className="flex items-center text-slate-400" aria-hidden="true">
              <ChevronRight className="size-3" />
            </li>
            <li className="flex items-center">
              <Link href={ROUTES.TOOLS} className="hover:text-slate-900">
                Tools
              </Link>
            </li>
            {tool.category && (
              <>
                <li
                  className="flex items-center text-slate-400"
                  aria-hidden="true"
                >
                  <ChevronRight className="size-3" />
                </li>
                <li className="flex items-center">
                  <Link href={categoryPath} className="hover:text-slate-900">
                    {tool.category}
                  </Link>
                </li>
              </>
            )}
            <li className="flex items-center text-slate-400" aria-hidden="true">
              <ChevronRight className="size-3" />
            </li>
            <li className="flex items-center">
              <span
                className="font-semibold text-slate-900"
                aria-current="page"
              >
                {tool.name}
              </span>
            </li>
          </ol>
        </nav>

        {isFutureLaunch && tool.launchYear && tool.launchWeek && (
          <ScheduledLaunchBanner
            launchYear={tool.launchYear}
            launchWeek={tool.launchWeek}
          />
        )}

        {/* Hero Header */}
        <header className="flex flex-col gap-6 border-b border-dashed border-border bg-white px-6 py-8 md:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="flex items-start gap-4 md:gap-5">
              <ProductLogo
                text={tool.name.slice(0, 2).toUpperCase()}
                imageUrl={
                  tool.logoUrl?.trim() || getFaviconUrl(tool.websiteUrl)
                }
                websiteUrl={tool.websiteUrl}
                alt={tool.name}
                bgColor="bg-slate-900"
                textColor="text-white"
                className="size-16 shrink-0 rounded-2xl border border-slate-200 text-2xl shadow-sm md:size-20 md:text-3xl"
              />
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="inline-flex items-center gap-2">
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                      {tool.name}
                    </h1>
                    <VerifiedBadge
                      tier={tool.tier as Tier}
                      className="size-6 md:size-7"
                    />
                  </div>
                  <LaunchBadge
                    submitterId={tool.submitterId}
                    tier={tool.tier}
                    createdAt={tool.createdAt}
                  />
                  <Badge
                    variant="outline"
                    className={pricingBadgeColor(tool.pricing as Pricing)}
                  >
                    {tool.pricing}
                  </Badge>
                </div>
                <p className="text-sm font-medium text-slate-600 md:text-base">
                  {tool.tagline}
                </p>
                <div className={quickAnswerBlock}>
                  <span className={monoLabel}>Is {tool.name} free?</span>
                  <p className={quickAnswerText}>{quickAnswer}</p>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  {(tool.tags ?? []).map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="rounded-none bg-slate-100 text-xs font-semibold text-slate-600"
                    >
                      {tag}
                    </Badge>
                  ))}
                  {hasBuiltWithPage && (
                    <>
                      <Link
                        href={ROUTES.BUILT_WITH(tool.slug)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                      >
                        <Hammer className="size-3" />
                        {tool.buildsCount}{" "}
                        {tool.buildsCount === 1 ? "build" : "builds"}
                      </Link>
                      <span className="text-slate-300">•</span>
                    </>
                  )}
                  {hasAlternativesPage && (
                    <Link
                      href={ROUTES.ALTERNATIVES(tool.slug)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline"
                    >
                      <Scale className="size-3" />
                      Alternatives
                    </Link>
                  )}
                  {tool.createdAt && (
                    <span className="text-xs text-slate-500">
                      Added{" "}
                      <time dateTime={new Date(tool.createdAt).toISOString()}>
                        {new Date(tool.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </time>
                    </span>
                  )}
                  {tool.updatedAt && (
                    <span className="text-xs text-slate-500">
                      · Updated{" "}
                      <time dateTime={new Date(tool.updatedAt).toISOString()}>
                        {new Date(tool.updatedAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </time>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <ToolActionButtons
              slug={tool.slug}
              toolId={tool.id}
              tier={tool.tier}
              badgeVerified={tool.badgeVerified}
              initialUpvotes={tool.upvotesCount}
              websiteUrl={tool.websiteUrl}
              isViewOnly={isFutureLaunch}
            />
          </div>

          {hasSocialLinks && (
            <div className="flex items-center justify-center pt-1">
              <EntitySocialLinks
                websiteUrl={tool.websiteUrl}
                githubUrl={tool.githubUrl}
                twitterUrl={tool.twitterUrl}
                linkedinUrl={tool.linkedinUrl}
                discordUrl={tool.discordUrl}
                appStoreUrl={tool.appStoreUrl}
                playStoreUrl={tool.playStoreUrl}
                chromeExtensionUrl={tool.chromeExtensionUrl}
                tier={tool.tier}
                className="justify-center"
              />
            </div>
          )}

          {/* Ask AI Sub-tray with dashed divider */}
          <div className="-mx-6 mt-2 -mb-8 flex flex-col gap-3 border-t border-dashed border-border bg-slate-50/50 px-6 py-4 sm:flex-row sm:items-center sm:justify-between md:-mx-8 md:px-8">
            <div className="flex shrink-0 items-center gap-2">
              <Sparkles className="size-3.5 text-blue-600" />
              <span className="font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                ASK AI
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              {AI_PROVIDERS.map((ai) => (
                <div key={ai.id} className="group/btn relative inline-flex">
                  <a
                    href={`${ai.url}${encodeURIComponent(aiPrompt)}`}
                    target="_blank"
                    rel={NOFOLLOW_LINK_REL}
                    className={footerAiButton}
                    title={`Ask ${ai.name} about ${tool.name}`}
                  >
                    <Image
                      src={ai.icon}
                      alt={ai.name}
                      width={14}
                      height={14}
                      className="object-contain mix-blend-multiply"
                    />
                    <span className="text-xs font-medium text-slate-700 transition-colors group-hover/btn:text-slate-950">
                      {ai.name}
                    </span>
                  </a>
                  <HoverOutline />
                </div>
              ))}
            </div>
          </div>
        </header>

        {/* Section 1: What is {tool.name}? */}
        <section className="border-b border-dashed border-border bg-white">
          <DetailSectionHeader
            title={`What is ${tool.name}?`}
            subtitle="Overview, core features, and developer capabilities"
            icon={Info}
            theme="blue"
          />
          <div className={sectionContentBox}>
            <p
              className={cn(
                detailSectionText,
                "text-base leading-relaxed font-normal text-slate-700"
              )}
            >
              {tool.description ??
                `${tool.name} is a developer tool and software building block cataloged on ${SITE_CONFIG.name}.`}
            </p>
          </div>
        </section>

        {/* Screenshots Gallery (if present) */}
        {tool.images && tool.images.length > 0 && (
          <section className="border-b border-dashed border-border bg-white">
            <DetailSectionHeader
              title="Screenshots & Gallery"
              icon={ImageIcon}
              theme="sky"
            />
            <div className="bg-slate-50/20 p-6 md:p-8">
              <ScreenshotsCarousel images={tool.images} title={tool.name} />
            </div>
          </section>
        )}

        {/* Demo Video (if present) */}
        {tool.demoVideoUrl && (
          <section className="border-b border-dashed border-border bg-white">
            <DetailSectionHeader
              title="Product Demo Video"
              icon={Video}
              theme="violet"
            />
            <div className="p-6 md:p-8">
              <div className="aspect-video max-w-3xl overflow-hidden rounded-xl border border-dashed border-border bg-black shadow-xs">
                {tool.demoVideoUrl.includes("youtube.com") ||
                tool.demoVideoUrl.includes("youtu.be") ? (
                  <iframe
                    src={tool.demoVideoUrl
                      .replace("watch?v=", "embed/")
                      .replace("youtu.be/", "youtube.com/embed/")}
                    title={`${tool.name} demo video`}
                    className="size-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : tool.demoVideoUrl.includes("loom.com") ? (
                  <iframe
                    src={tool.demoVideoUrl.replace("share/", "embed/")}
                    title={`${tool.name} loom demo`}
                    className="size-full border-0"
                    allowFullScreen
                  />
                ) : (
                  <video
                    src={tool.demoVideoUrl}
                    controls
                    className="size-full"
                  />
                )}
              </div>
            </div>
          </section>
        )}

        {/* Use Cases (if present) */}
        {tool.useCases && (
          <section className="border-b border-dashed border-border bg-white">
            <DetailSectionHeader
              title="Target Use Cases"
              icon={Target}
              theme="emerald"
            />
            <div className={sectionContentBox}>
              <p className={detailSectionText}>{tool.useCases}</p>
            </div>
          </section>
        )}

        {launchProfile && (
          <LaunchProfileSection itemName={tool.name} blog={launchProfile} />
        )}

        {/* Section 3: Value Proposition & Deep Dive */}
        {(tool.problemStatement || tool.solution || tool.uniqueValue) && (
          <section className="border-b border-dashed border-border bg-white">
            <DetailSectionHeader
              title="Value Proposition & Deep Dive"
              icon={Sparkles}
              theme="amber"
            />

            <div className={toolDeepDiveContainer}>
              {tool.problemStatement && (
                <div className={deepDiveItem}>
                  <div className={deepDiveItemHeader}>
                    <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-sm bg-rose-100 font-mono text-[10px] font-bold text-rose-700">
                      01
                    </span>
                    <h3 className={deepDiveItemTitle}>The Problem It Solves</h3>
                  </div>
                  <p className={deepDiveItemText}>{tool.problemStatement}</p>
                </div>
              )}

              {tool.solution && (
                <div className={deepDiveItem}>
                  <div className={deepDiveItemHeader}>
                    <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-sm bg-emerald-100 font-mono text-[10px] font-bold text-emerald-700">
                      02
                    </span>
                    <h3 className={deepDiveItemTitle}>The Solution</h3>
                  </div>
                  <p className={deepDiveItemText}>{tool.solution}</p>
                </div>
              )}

              {tool.uniqueValue && (
                <div className={deepDiveItem}>
                  <div className={deepDiveItemHeader}>
                    <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-sm bg-indigo-100 font-mono text-[10px] font-bold text-indigo-700">
                      03
                    </span>
                    <h3 className={deepDiveItemTitle}>What Makes It Unique</h3>
                  </div>
                  <p className={deepDiveItemText}>{tool.uniqueValue}</p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Section 4: AI Summary / Direct Answers (GEO / AEO) */}
        {/* {tool.aiContext && (
          <section className="border-b border-dashed border-border bg-white">
            <DetailSectionHeader
              title="AI Overview & Direct Answers"
              subtitle="Machine-readable knowledge snapshot optimized for LLMs and developer search engines"
              icon={Cpu}
              theme="indigo"
            />
            <div className="bg-indigo-50/15 px-6 py-6 md:px-8">
              <p className="max-w-4xl text-xs leading-relaxed whitespace-pre-line text-slate-700 sm:text-sm">
                {tool.aiContext}
              </p>
            </div>
          </section>
        )} */}

        {/* Section 6: Q&A Section */}
        {toolFaqs.length > 0 && (
          <section className="border-b border-dashed border-border bg-white">
            <DetailSectionHeader
              title="Frequently Asked Questions"
              subtitle={`Common questions and technical details about ${tool.name}`}
              icon={HelpCircle}
              theme="teal"
            />

            <div className={faqContainer}>
              {toolFaqs.map((faq, idx) => (
                <div
                  key={faq.id ?? `${faq.question}-${idx}`}
                  className={faqItem}
                >
                  <div className={faqQuestionHeader}>
                    <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-sm bg-teal-100 font-mono text-[10px] font-bold text-teal-800">
                      Q{idx + 1}
                    </span>
                    <h3 className={faqQuestionText}>{faq.question}</h3>
                  </div>
                  <p className={faqAnswerText}>{faq.answer}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Section 4: Tool Specifications */}
        <section className="border-b border-dashed border-border bg-white">
          <DetailSectionHeader
            title="Tool Specifications"
            subtitle={`Technical overview, pricing model, and ecosystem statistics for ${tool.name}`}
            icon={Sliders}
            theme="slate"
          />

          <div className={specContainer}>
            {tool.targetAudience && (
              <div className={specRow}>
                <div className={specRowHeader}>
                  <span className={specBadge}>
                    <Target className="size-3 text-slate-600" />
                  </span>
                  <h3 className={specRowTitle}>Target Audience</h3>
                </div>
                <span className={specRowValue}>{tool.targetAudience}</span>
              </div>
            )}

            <div className={specRow}>
              <div className={specRowHeader}>
                <span className={specBadge}>
                  <DollarSign className="size-3 text-slate-600" />
                </span>
                <h3 className={specRowTitle}>Pricing Model</h3>
              </div>
              <span className={specRowValue}>{tool.pricing}</span>
            </div>

            <div className={specRow}>
              <div className={specRowHeader}>
                <span className={specBadge}>
                  <Hammer className="size-3 text-slate-600" />
                </span>
                <h3 className={specRowTitle}>Ecosystem Builds</h3>
              </div>
              <span className="text-xs font-bold text-blue-600 sm:text-sm">
                {tool.buildsCount.toLocaleString()} projects
              </span>
            </div>

            <LaunchWeekSpecRow
              launchYear={tool.launchYear}
              launchWeek={tool.launchWeek}
              createdAt={tool.createdAt}
            />

            <div className={specRow}>
              <div className={specRowHeader}>
                <span className={specBadge}>
                  <FolderGit2 className="size-3 text-slate-600" />
                </span>
                <h3 className={specRowTitle}>Category</h3>
              </div>
              {tool.category ? (
                <Link
                  href={categoryPath}
                  className={cn(
                    specRowValue,
                    "hover:text-blue-600 hover:underline"
                  )}
                >
                  {tool.category}
                </Link>
              ) : (
                <span className={specRowValue}>Developer Tool</span>
              )}
            </div>

            <div className={specRow}>
              <div className={specRowHeader}>
                <span className={specBadge}>
                  <Laptop className="size-3 text-slate-600" />
                </span>
                <h3 className={specRowTitle}>Platforms</h3>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {tool.platforms && tool.platforms.length > 0 ? (
                  tool.platforms.map((platformId) => {
                    const platformConfig = PLATFORMS.find(
                      (p) => p.id === platformId
                    )
                    return (
                      <span key={platformId} className={specPlatformBadge}>
                        {platformConfig?.logo && (
                          <Image
                            src={platformConfig.logo}
                            alt={platformConfig.label}
                            width={14}
                            height={14}
                            className="size-3.5 object-contain"
                          />
                        )}
                        {platformConfig?.label ?? platformId}
                      </span>
                    )
                  })
                ) : (
                  <span className={specRowValue}>Web / Cloud</span>
                )}
              </div>
            </div>

            {(tool.websiteUrl || tool.githubUrl) && (
              <div className={specRow}>
                <div className={specRowHeader}>
                  <span className={specBadge}>
                    <Globe className="size-3 text-slate-600" />
                  </span>
                  <h3 className={specRowTitle}>Official Resources</h3>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
                  {tool.websiteUrl && (
                    <a
                      href={getOutboundUrl(tool.websiteUrl)}
                      target="_blank"
                      rel={outboundRel}
                      className="font-medium text-blue-600 hover:underline"
                    >
                      Official Website ↗
                    </a>
                  )}
                  {tool.githubUrl && (
                    <a
                      href={tool.githubUrl}
                      target="_blank"
                      rel={NOFOLLOW_LINK_REL}
                      className="font-medium text-slate-700 hover:text-slate-900 hover:underline"
                    >
                      GitHub Repository ↗
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Section 5: The Maker */}
        <MakerDetailSection
          entityName={tool.name}
          name={tool.submitterName}
          username={tool.submitterUsername}
          avatarUrl={tool.submitterAvatarUrl}
        />

        {/* Section: Comments & Community Discussion */}
        {isFutureLaunch ? (
          <section className="border-b border-dashed border-border bg-slate-50/40 px-6 py-6 text-xs text-slate-600 md:px-8">
            Community upvoting, bookmarking, and comments open when{" "}
            <span className="font-semibold text-slate-900">{tool.name}</span>{" "}
            launches in Week {tool.launchWeek}, {tool.launchYear}.
          </section>
        ) : (
          <CommentsSection
            entityType="tool"
            slug={tool.slug}
            entityName={tool.name}
          />
        )}

        {/* Section 6: Products Built with this Tool */}
        <section className="border-b border-dashed border-border bg-white">
          <DetailSectionHeader
            title={`Products Built With ${tool.name}`}
            subtitle={`Discover projects and applications using ${tool.name} in production`}
            icon={Package}
            theme="blue"
          >
            <Button
              variant="outline"
              size="sm"
              render={<Link href={ROUTES.SHOWCASE_TOOL(tool.slug)} />}
              className="self-start rounded-none text-xs sm:self-auto"
            >
              <PlusCircle className="mr-1.5 size-3.5" />
              Submit Your Build
            </Button>
          </DetailSectionHeader>

          {builtWithProducts.length > 0 ? (
            <div className="flex flex-col">
              {builtWithProducts.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={idx}
                  showMedals={false}
                  showTrendingBadge={false}
                />
              ))}
              {hasBuiltWithPage && (
                <div className="border-t border-dashed border-border bg-slate-50/50 px-6 py-3 text-center md:px-8">
                  <Link
                    href={ROUTES.BUILT_WITH(tool.slug)}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    View all {tool.buildsCount} products built with {tool.name}{" "}
                    ↗
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center bg-slate-50/40 px-6 py-12 text-center md:px-8">
              <Package className="mb-2 size-8 text-slate-400" />
              <h3 className="text-sm font-semibold text-slate-800">
                0 products built with {tool.name}
              </h3>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Built on {tool.name}?{" "}
                <Link
                  href={ROUTES.SHOWCASE_TOOL(tool.slug)}
                  className={inlineTextLink}
                >
                  List it
                </Link>{" "}
                and it shows up here.
              </p>
              <div className="mt-3">
                <Button
                  size="sm"
                  nativeButton={false}
                  render={<Link href={ROUTES.SHOWCASE_TOOL(tool.slug)} />}
                  className="rounded-none text-xs"
                >
                  <PlusCircle className="mr-1.5 size-3.5" />
                  List Your Project
                </Button>
              </div>
            </div>
          )}
        </section>

        {/* Section: Related Tools in the same category */}
        <RelatedToolsSection
          tools={relatedTools}
          categoryName={tool.category}
        />

        {hasAlternativesPage && (
          <div className="border-b border-dashed border-border bg-slate-50/50 px-6 py-3 text-center md:px-8">
            <Link
              href={ROUTES.ALTERNATIVES(tool.slug)}
              className={smallTextLink}
            >
              Compare {tool.name} alternatives & competitors ↗
            </Link>
          </div>
        )}

        <ToolComparisonLinks toolSlug={tool.slug} toolName={tool.name} />

        {/* Section 7: Ecosystem Callout */}
        <section className="border-b border-dashed border-border bg-slate-50/70 px-6 py-10 md:px-8 md:py-12">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-indigo-700 uppercase">
                <Layers className="size-4 text-indigo-600" /> Ecosystem Showcase
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                Built something with {tool.name}?
              </h3>
              <p className="max-w-2xl text-xs text-slate-600">
                Showcase your project on {SITE_CONFIG.name} and get discovered
                by developers searching for tools in this stack.
              </p>
              <p className="text-xs text-slate-500">
                Launching your own dev tool?{" "}
                <Link
                  href={ROUTES.GUIDE_LAUNCH_DEVTOOLS}
                  className={inlineTextLink}
                >
                  Where to launch developer tools →
                </Link>
              </p>
            </div>
            <Button
              variant="default"
              size="sm"
              nativeButton={false}
              className="self-start rounded-none bg-slate-900 text-white hover:bg-slate-800 md:self-auto"
              render={<Link href={ROUTES.SHOWCASE_TOOL(tool.slug)} />}
            >
              <PlusCircle className="mr-1.5 size-3.5" />
              Submit Your Build
            </Button>
          </div>
        </section>
      </article>
    </>
  )
}

export default ToolDetailPage
