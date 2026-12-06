import type { Metadata } from "next"
import { notFound, permanentRedirect } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import {
  ChevronRight,
  ArrowLeft,
  Sparkles,
  Wrench,
  Info,
  Image as ImageIcon,
  Video,
  Target,
  Sliders,
  DollarSign,
  FolderGit2,
  Globe,
  Laptop,
  HelpCircle,
} from "lucide-react"
import { resolveProduct } from "@/lib/products/resolve-product"
import { resolveTool } from "@/lib/tools/resolve-tool"
import { hasLaunched } from "@/lib/catalog/visibility"
import { getISOWeekRange } from "@/utils/iso-weeks"
import { ScheduledLaunchBanner } from "@/components/shared/scheduled-launch-banner"
import { SITE_CONFIG } from "@/constants/site"
import { ROUTES } from "@/constants/routes"
import { getSocialCardImage } from "@/lib/seo/social-image"
import { formatGeoMetaTags } from "@/utils/country"
import { AI_PROVIDERS } from "@/constants/ai-providers"
import { AI_PROMPTS } from "@/lib/prompts"
import { PLATFORMS } from "@/constants/platforms"
import { EntitySocialLinks } from "@/components/shared/entity-social-links"
import { getProductStaticParams } from "@/lib/catalog/static-params"
import { getRelatedProducts } from "@/db/queries/products/get"
import { getProductFaqs } from "@/db/queries/faqs/get-faqs"
import { MakerDetailSection } from "@/components/shared/maker-detail-section"
import { RelatedProductsSection } from "@/components/products/related-products-section"
import {
  productSchema,
  breadcrumbSchema,
  faqSchema,
  buildEntityGraph,
  safeJsonLd,
} from "@/lib/seo/schema"
import { formatTitle, firstText, formatMetaDescription } from "@/utils/seo"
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
import { Badge } from "@/components/ui/badge"
import { ProductActionButtons } from "@/components/products/product-action-buttons"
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
  techStackChipLink,
} from "@/utils/styles"
import type { Tier, Pricing } from "@/constants/plans"

interface ProductPageProps {
  params: Promise<{ slug: string }>
}

export const revalidate = 604800

export const generateStaticParams = getProductStaticParams

export const generateMetadata = async ({
  params,
}: ProductPageProps): Promise<Metadata> => {
  const { slug } = await params
  const product = await resolveProduct(slug)

  if (!product) {
    return {
      title: "Product Not Found",
      description: "The requested developer product could not be found.",
      robots: {
        index: false,
        follow: false,
      },
    }
  }

  const title = product.metaTitle
    ? formatTitle(product.metaTitle)
    : formatTitle(product.name, product.tagline)
  const description = formatMetaDescription(
    firstText(
      product.metaDescription,
      product.description,
      product.tagline,
      `Explore ${product.name} on ${SITE_CONFIG.name}. Verified developer product launch featuring architecture breakdown, live demo, and maker insights.`
    ),
    155
  )
  const canonicalUrl = `${SITE_CONFIG.url}/products/${product.slug}`
  const keywords = product.keywords
    ? product.keywords.split(",").map((k) => k.trim())
    : [
        product.name,
        ...(product.tags ?? []),
        "developer product",
        "verified developer launch",
        "software",
        SITE_CONFIG.name,
      ]

  const socialImage = getSocialCardImage(product.logoUrl, product.images)
  const geoTags = formatGeoMetaTags(
    product.submitterCountry,
    product.submitterState
  )

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    ...(Object.keys(geoTags).length > 0 ? { other: geoTags } : {}),
    openGraph: {
      title: `${title} | ${SITE_CONFIG.name}`,
      description,
      url: canonicalUrl,
      siteName: SITE_CONFIG.name,
      type: "website",
      images: [
        {
          url: socialImage,
          width: 1200,
          height: 630,
          alt: `${product.name} on ${SITE_CONFIG.name}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_CONFIG.name}`,
      description,
      images: [socialImage],
    },
  }
}

const ProductDetailPage = async ({ params }: ProductPageProps) => {
  const { slug } = await params
  const product = await resolveProduct(slug)

  if (!product) {
    const tool = await resolveTool(slug)
    if (tool) {
      permanentRedirect(ROUTES.TOOL(slug))
    }
    notFound()
  }

  const siteUrl = SITE_CONFIG.url
  const productUrl = `${siteUrl}/products/${product.slug}`

  const [relatedProducts, customFaqs, launchProfile] = await Promise.all([
    product.categoryId
      ? getRelatedProducts(product.categoryId, product.id, 4)
      : [],
    getProductFaqs(product.id),
    getLiveBlogForItem("product", product.id),
  ])
  const categoryPath = getCategoryPath("product", product.categorySlug)
  const outboundRel = getLinkRel(product.tier, product.badgeVerified)
  const isFutureLaunch = !hasLaunched({
    launchYear: product.launchYear,
    launchWeek: product.launchWeek,
  })
  const releaseDate =
    isFutureLaunch && product.launchYear && product.launchWeek
      ? getISOWeekRange(
          product.launchYear,
          product.launchWeek
        ).startDate.toISOString()
      : undefined

  const prodJsonLd = productSchema({
    name: product.name,
    description: product.description,
    url: productUrl,
    slug: product.slug,
    logoUrl: product.logoUrl,
    keywords: product.keywords,
    pricing: product.pricing,
    tier: product.tier,
    asoCategory: product.asoCategory,
    category: product.category,
    platforms: product.platforms,
    likesCount: product.likesCount,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
    releaseDate,
    targetAudience: product.targetAudience,
    problemStatement: product.problemStatement,
    solution: product.solution,
    uniqueValue: product.uniqueValue,
    githubUrl: product.githubUrl,
    twitterUrl: product.twitterUrl,
    linkedinUrl: product.linkedinUrl,
    discordUrl: product.discordUrl,
    appStoreUrl: product.appStoreUrl,
    playStoreUrl: product.playStoreUrl,
    chromeExtensionUrl: product.chromeExtensionUrl,
    websiteUrl: product.websiteUrl,
    countryOfOrigin: product.submitterCountry,
    spatialCoverage: product.geoTarget,
    author: product.submitterName
      ? {
          name: product.submitterName,
          url: product.submitterUsername
            ? `${siteUrl}/makers/${product.submitterUsername}`
            : undefined,
          country: product.submitterCountry,
        }
      : undefined,
    screenshots: product.images,
    videoUrl: product.demoVideoUrl,
    builtWith: (product.builtWithTools ?? []).map((t) => ({
      name: t.name,
      url: t.toolSlug ? `${siteUrl}${ROUTES.TOOL(t.toolSlug)}` : undefined,
    })),
  })

  const breadcrumbJsonLd = breadcrumbSchema([
    { name: "Home", url: siteUrl },
    { name: "Products", url: `${siteUrl}${ROUTES.PRODUCTS}` },
    ...(product.category
      ? [
          {
            name: product.category,
            url: toAbsoluteUrl(categoryPath),
          },
        ]
      : []),
    { name: product.name, url: productUrl },
  ])

  const productFaqs = customFaqs.map((f) => ({
    id: f.id,
    question: f.question,
    answer: f.answer,
  }))

  const aiPrompt = AI_PROMPTS.product(
    product.name,
    product.tagline,
    product.aiContext || product.description,
    productUrl,
    `${productUrl}.md`
  )

  const entitySchemas = [
    prodJsonLd,
    breadcrumbJsonLd,
    productFaqs.length > 0 ? faqSchema(productFaqs, `${productUrl}#faq`) : null,
  ].filter(Boolean) as Record<string, unknown>[]
  const unifiedJsonLd = buildEntityGraph(entitySchemas)

  const hasSocialLinks = Boolean(
    product.websiteUrl ||
    product.githubUrl ||
    product.twitterUrl ||
    product.linkedinUrl ||
    product.discordUrl ||
    product.appStoreUrl ||
    product.playStoreUrl ||
    product.chromeExtensionUrl
  )

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(unifiedJsonLd) }}
      />

      {!isFutureLaunch && (
        <GaItemViewTracker
          itemId={product.id}
          itemName={product.name}
          itemCategory={product.category}
          itemType="product"
          slug={product.slug}
          tier={product.tier}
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
              <Link href={ROUTES.PRODUCTS} className="hover:text-slate-900">
                Products
              </Link>
            </li>
            {product.category && (
              <>
                <li
                  className="flex items-center text-slate-400"
                  aria-hidden="true"
                >
                  <ChevronRight className="size-3" />
                </li>
                <li className="flex items-center">
                  <Link href={categoryPath} className="hover:text-slate-900">
                    {product.category}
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
                {product.name}
              </span>
            </li>
          </ol>
        </nav>

        {isFutureLaunch && product.launchYear && product.launchWeek && (
          <ScheduledLaunchBanner
            launchYear={product.launchYear}
            launchWeek={product.launchWeek}
          />
        )}

        {/* Hero Header */}
        <header className="flex flex-col gap-6 border-b border-dashed border-border bg-white px-6 py-8 md:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="flex items-start gap-4 md:gap-5">
              <ProductLogo
                text={product.name.slice(0, 2).toUpperCase()}
                imageUrl={
                  product.logoUrl?.trim() || getFaviconUrl(product.websiteUrl)
                }
                websiteUrl={product.websiteUrl}
                alt={product.name}
                bgColor="bg-slate-900"
                textColor="text-white"
                className="size-16 shrink-0 rounded-2xl border border-slate-200 text-2xl shadow-sm md:size-20 md:text-3xl"
              />
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="inline-flex items-center gap-2">
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                      {product.name}
                    </h1>
                    <VerifiedBadge
                      tier={product.tier as Tier}
                      className="size-6 md:size-7"
                    />
                  </div>
                  <LaunchBadge
                    submitterId={product.submitterId}
                    tier={product.tier}
                    createdAt={product.createdAt}
                  />
                  <Badge
                    variant="outline"
                    className={pricingBadgeColor(product.pricing as Pricing)}
                  >
                    {product.pricing}
                  </Badge>
                </div>
                <p className="text-sm font-medium text-slate-600 md:text-base">
                  {product.tagline}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  {product.tags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="rounded-none bg-slate-100 text-xs font-semibold text-slate-600"
                    >
                      {tag}
                    </Badge>
                  ))}
                  {product.createdAt && (
                    <span className="text-xs text-slate-500">
                      Added{" "}
                      <time
                        dateTime={new Date(product.createdAt).toISOString()}
                      >
                        {new Date(product.createdAt).toLocaleDateString(
                          "en-US",
                          {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          }
                        )}
                      </time>
                    </span>
                  )}
                  {product.updatedAt && (
                    <span className="text-xs text-slate-500">
                      · Updated{" "}
                      <time
                        dateTime={new Date(product.updatedAt).toISOString()}
                      >
                        {new Date(product.updatedAt).toLocaleDateString(
                          "en-US",
                          {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          }
                        )}
                      </time>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <ProductActionButtons
              slug={product.slug}
              productId={product.id}
              tier={product.tier}
              badgeVerified={product.badgeVerified}
              initialLikes={product.likesCount}
              websiteUrl={product.websiteUrl}
              isViewOnly={isFutureLaunch}
            />
          </div>

          {hasSocialLinks && (
            <div className="flex items-center justify-center pt-1">
              <EntitySocialLinks
                websiteUrl={product.websiteUrl}
                githubUrl={product.githubUrl}
                twitterUrl={product.twitterUrl}
                linkedinUrl={product.linkedinUrl}
                discordUrl={product.discordUrl}
                appStoreUrl={product.appStoreUrl}
                playStoreUrl={product.playStoreUrl}
                chromeExtensionUrl={product.chromeExtensionUrl}
                tier={product.tier}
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
                    title={`Ask ${ai.name} about ${product.name}`}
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

        {/* Section 1: What is {product.name}? */}
        <section className="border-b border-dashed border-border bg-white">
          <DetailSectionHeader
            title={`What is ${product.name}?`}
            subtitle="Overview, problem solved, and key features"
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
              {product.description ??
                `${product.name} is a developer product cataloged on ${SITE_CONFIG.name}.`}
            </p>
          </div>
        </section>

        {/* Screenshots Gallery (if present) */}
        {product.images && product.images.length > 0 && (
          <section className="border-b border-dashed border-border bg-white">
            <DetailSectionHeader
              title="Screenshots & Gallery"
              icon={ImageIcon}
              theme="sky"
            />
            <div className="bg-slate-50/20 p-6 md:p-8">
              <ScreenshotsCarousel
                images={product.images}
                title={product.name}
              />
            </div>
          </section>
        )}

        {/* Demo Video (if present) */}
        {product.demoVideoUrl && (
          <section className="border-b border-dashed border-border bg-white">
            <DetailSectionHeader
              title="Product Demo Video"
              icon={Video}
              theme="violet"
            />
            <div className="p-6 md:p-8">
              <div className="aspect-video max-w-3xl overflow-hidden rounded-xl border border-dashed border-border bg-black shadow-xs">
                {product.demoVideoUrl.includes("youtube.com") ||
                product.demoVideoUrl.includes("youtu.be") ? (
                  <iframe
                    src={product.demoVideoUrl
                      .replace("watch?v=", "embed/")
                      .replace("youtu.be/", "youtube.com/embed/")}
                    title={`${product.name} demo video`}
                    className="size-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : product.demoVideoUrl.includes("loom.com") ? (
                  <iframe
                    src={product.demoVideoUrl.replace("share/", "embed/")}
                    title={`${product.name} loom demo`}
                    className="size-full border-0"
                    allowFullScreen
                  />
                ) : (
                  <video
                    src={product.demoVideoUrl}
                    controls
                    className="size-full"
                  />
                )}
              </div>
            </div>
          </section>
        )}

        {/* Use Cases (if present) */}
        {product.useCases && (
          <section className="border-b border-dashed border-border bg-white">
            <DetailSectionHeader
              title="Target Use Cases"
              icon={Target}
              theme="emerald"
            />
            <div className={sectionContentBox}>
              <p className={detailSectionText}>{product.useCases}</p>
            </div>
          </section>
        )}

        {launchProfile && (
          <LaunchProfileSection itemName={product.name} blog={launchProfile} />
        )}

        {/* Section 3: Value Proposition & Deep Dive */}
        {(product.problemStatement ||
          product.solution ||
          product.uniqueValue) && (
          <section className="border-b border-dashed border-border bg-white">
            <DetailSectionHeader
              title="Value Proposition & Deep Dive"
              icon={Sparkles}
              theme="amber"
            />

            <div className={toolDeepDiveContainer}>
              {product.problemStatement && (
                <div className={deepDiveItem}>
                  <div className={deepDiveItemHeader}>
                    <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-sm bg-rose-100 font-mono text-[10px] font-bold text-rose-700">
                      01
                    </span>
                    <h3 className={deepDiveItemTitle}>The Problem It Solves</h3>
                  </div>
                  <p className={deepDiveItemText}>{product.problemStatement}</p>
                </div>
              )}

              {product.solution && (
                <div className={deepDiveItem}>
                  <div className={deepDiveItemHeader}>
                    <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-sm bg-emerald-100 font-mono text-[10px] font-bold text-emerald-700">
                      02
                    </span>
                    <h3 className={deepDiveItemTitle}>The Solution</h3>
                  </div>
                  <p className={deepDiveItemText}>{product.solution}</p>
                </div>
              )}

              {product.uniqueValue && (
                <div className={deepDiveItem}>
                  <div className={deepDiveItemHeader}>
                    <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-sm bg-indigo-100 font-mono text-[10px] font-bold text-indigo-700">
                      03
                    </span>
                    <h3 className={deepDiveItemTitle}>What Makes It Unique</h3>
                  </div>
                  <p className={deepDiveItemText}>{product.uniqueValue}</p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Section 5: Tech Stack & Tools Used */}
        {product.builtWithTools && product.builtWithTools.length > 0 && (
          <section className="border-b border-dashed border-border bg-white">
            <DetailSectionHeader
              title="Tech Stack & Tools Used"
              subtitle={`Developer tools, APIs, and infrastructure powering ${product.name}`}
              icon={Wrench}
              theme="indigo"
            />

            <div className="flex flex-wrap gap-2.5 p-6 md:p-8">
              {product.builtWithTools.map((t) =>
                t.toolSlug ? (
                  <Link
                    key={t.name}
                    href={ROUTES.TOOL(t.toolSlug)}
                    className={techStackChipLink}
                  >
                    <Wrench className="size-3.5 text-indigo-600" />
                    <span>{t.name}</span>
                  </Link>
                ) : (
                  <Link
                    key={t.name}
                    href={`/tools?q=${encodeURIComponent(t.name)}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-dashed border-border bg-slate-50/50 px-3.5 py-2 text-xs font-medium text-slate-700 transition-all hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-900"
                  >
                    <Wrench className="size-3.5 text-slate-400" />
                    <span>{t.name}</span>
                  </Link>
                )
              )}
            </div>
            <div className="border-t border-dashed border-border bg-slate-50/50 px-6 py-3 text-xs text-slate-600 md:px-8">
              <span>
                Looking for live tech-stack architectures? Explore developer
                tools in the{" "}
              </span>
              <Link
                href={ROUTES.DISCOVER_POPULAR_BUILDING_BLOCKS}
                className="font-semibold text-indigo-600 hover:underline"
              >
                Building Blocks Directory →
              </Link>
            </div>
          </section>
        )}

        {/* Section 6: Frequently Asked Questions */}
        {productFaqs.length > 0 && (
          <section className="border-b border-dashed border-border bg-white">
            <DetailSectionHeader
              title="Frequently Asked Questions"
              subtitle={`Common questions and developer answers about ${product.name}`}
              icon={HelpCircle}
              theme="teal"
            />

            <div className={faqContainer}>
              {productFaqs.map((faq, idx) => (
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

        {/* Section 4: Product Specifications */}
        <section className="border-b border-dashed border-border bg-white">
          <DetailSectionHeader
            title="Product Specifications"
            subtitle={`Technical overview, pricing model, and supported platforms for ${product.name}`}
            icon={Sliders}
            theme="slate"
          />

          <div className={specContainer}>
            {product.targetAudience && (
              <div className={specRow}>
                <div className={specRowHeader}>
                  <span className={specBadge}>
                    <Target className="size-3 text-slate-600" />
                  </span>
                  <h3 className={specRowTitle}>Target Audience</h3>
                </div>
                <span className={specRowValue}>{product.targetAudience}</span>
              </div>
            )}

            <div className={specRow}>
              <div className={specRowHeader}>
                <span className={specBadge}>
                  <DollarSign className="size-3 text-slate-600" />
                </span>
                <h3 className={specRowTitle}>Pricing Model</h3>
              </div>
              <span className={specRowValue}>{product.pricing}</span>
            </div>

            <LaunchWeekSpecRow
              launchYear={product.launchYear}
              launchWeek={product.launchWeek}
              createdAt={product.createdAt}
            />

            <div className={specRow}>
              <div className={specRowHeader}>
                <span className={specBadge}>
                  <FolderGit2 className="size-3 text-slate-600" />
                </span>
                <h3 className={specRowTitle}>Category</h3>
              </div>
              {product.category ? (
                <Link
                  href={categoryPath}
                  className={cn(
                    specRowValue,
                    "hover:text-blue-600 hover:underline"
                  )}
                >
                  {product.category}
                </Link>
              ) : (
                <span className={specRowValue}>Developer Tools</span>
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
                {product.platforms && product.platforms.length > 0 ? (
                  product.platforms.map((platformId) => {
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

            {(product.websiteUrl || product.githubUrl) && (
              <div className={specRow}>
                <div className={specRowHeader}>
                  <span className={specBadge}>
                    <Globe className="size-3 text-slate-600" />
                  </span>
                  <h3 className={specRowTitle}>Official Resources</h3>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
                  {product.websiteUrl && (
                    <a
                      href={getOutboundUrl(product.websiteUrl)}
                      target="_blank"
                      rel={outboundRel}
                      className="font-medium text-blue-600 hover:underline"
                    >
                      Official Website ↗
                    </a>
                  )}
                  {product.githubUrl && (
                    <a
                      href={product.githubUrl}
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

        {/* Section 5: Built By */}
        <MakerDetailSection
          entityName={product.name}
          name={product.submitterName}
          username={product.submitterUsername}
          avatarUrl={product.submitterAvatarUrl}
        />

        {/* Section: Comments & Community Discussion */}
        {isFutureLaunch ? (
          <section className="border-b border-dashed border-border bg-slate-50/40 px-6 py-6 text-xs text-slate-600 md:px-8">
            Community voting, bookmarking, and comments open when{" "}
            <span className="font-semibold text-slate-900">{product.name}</span>{" "}
            launches in Week {product.launchWeek}, {product.launchYear}.
          </section>
        ) : (
          <CommentsSection
            entityType="product"
            slug={product.slug}
            entityName={product.name}
          />
        )}

        {/* Section: Related Products in the same category */}
        <RelatedProductsSection
          products={relatedProducts}
          categoryName={product.category}
        />

        {/* Section 7: Ecosystem Showcase */}
        {/* <section className="border-b border-dashed border-border bg-slate-50/70 px-6 py-10 md:px-8 md:py-12">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-indigo-700 uppercase">
                <Layers className="size-4 text-indigo-600" /> Ecosystem Showcase
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                Built with {product.name}?
              </h3>
              <p className="max-w-2xl text-xs text-slate-600">
                Showcase what you created using {product.name} and get featured
                in the {SITE_CONFIG.name} directory.
              </p>
            </div>
            <Button
              variant="default"
              size="sm"
              className="self-start rounded-none bg-slate-900 text-white hover:bg-slate-800 md:self-auto"
              render={<Link href={ROUTES.SHOWCASE} />}
            >
              <PlusCircle className="mr-1.5 size-3.5" />
              Showcase Your Build
            </Button>
          </div>
        </section> */}
      </article>
    </>
  )
}

export default ProductDetailPage
