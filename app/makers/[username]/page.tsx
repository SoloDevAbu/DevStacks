import type { Metadata } from "next"
import { notFound, permanentRedirect } from "next/navigation"
import Image from "next/image"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ToolCard } from "@/components/shared/tool-card"
import { ProductCard } from "@/components/shared/product-card"
import { AskAiBar } from "@/components/shared/ask-ai-bar"
import { CategoryFaqSection } from "@/components/shared/category-faqs"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { PageSection } from "@/components/shared/page-section"
import { getMakerProfile } from "@/db/queries/users/get-profile"
import { indexingRobots, isMakerIndexable } from "@/utils/indexing"
import { formatLocation, formatGeoMetaTags } from "@/utils/country"
import { cn } from "@/lib/utils"
import { SITE_CONFIG } from "@/constants/site"
import { getMakerStaticParams } from "@/lib/catalog/static-params"
import { ROUTES } from "@/constants/routes"
import { UGC_LINK_REL } from "@/utils/urls"
import { SOCIAL_LINK_CONFIGS, type SocialLinkConfig } from "@/constants/socials"
import { AI_PROMPTS } from "@/lib/prompts"
import {
  profilePageSchema,
  breadcrumbSchema,
  faqSchema,
  buildEntityGraph,
  safeJsonLd,
} from "@/lib/seo/schema"
import {
  canonicalWithMarkdown,
  formatMakerTitle,
  formatMetaDescription,
} from "@/utils/seo"
import {
  buildMakerSummary,
  collectMakerTopics,
} from "@/utils/makers/profile-seo"
import {
  compareLinkList,
  compareLinkPill,
  emptyListNotice,
  makerHeader,
  makerHeaderRow,
  makerName,
  pageHeaderMeta,
  proseParagraph,
  socialIconButton,
  socialIconImage,
} from "@/utils/styles"

export const revalidate = 604800

export const generateStaticParams = getMakerStaticParams

interface MakerPageProps {
  params: Promise<{ username: string }>
}

export const generateMetadata = async ({
  params,
}: MakerPageProps): Promise<Metadata> => {
  const { username } = await params
  const maker = await getMakerProfile(username)

  if (!maker) {
    return {
      title: "Maker Not Found",
      robots: {
        index: false,
        follow: false,
      },
    }
  }

  const isSubstantive = isMakerIndexable({
    listingsCount: maker.toolsCount + maker.productsCount,
    bio: maker.bio,
  })

  const displayName = maker.name || `@${maker.username}`
  const baseTitle = formatMakerTitle(displayName)
  const title = baseTitle
  const description = formatMetaDescription(
    buildMakerSummary(maker, displayName)
  )

  const profileUrl = `${SITE_CONFIG.url}/makers/${maker.username}`
  const geoTags = formatGeoMetaTags(maker.country, maker.state)

  return {
    title,
    description,
    keywords: [
      displayName,
      maker.username,
      "software developer",
      "indie maker",
      "developer profile",
      "tech stack",
      ...collectMakerTopics(maker, 4),
    ],
    alternates: canonicalWithMarkdown(profileUrl),
    robots: indexingRobots(isSubstantive),
    other: Object.keys(geoTags).length > 0 ? geoTags : undefined,
    openGraph: {
      title: `${baseTitle} | ${SITE_CONFIG.name}`,
      description,
      type: "profile",
      url: profileUrl,
      siteName: SITE_CONFIG.name,
      images: [
        {
          url: maker.avatarUrl || SITE_CONFIG.ogImageUrl,
          width: 800,
          height: 800,
          alt: displayName,
        },
      ],
    },
    twitter: {
      card: "summary",
      title: `${baseTitle} | ${SITE_CONFIG.name}`,
      description,
      images: [maker.avatarUrl || SITE_CONFIG.ogImageUrl],
    },
  }
}

export default async function MakerPage({ params }: MakerPageProps) {
  const { username } = await params
  const maker = await getMakerProfile(username)

  if (!maker) {
    notFound()
  }

  if (maker.username && decodeURIComponent(username) !== maker.username) {
    permanentRedirect(ROUTES.MAKER(maker.username))
  }

  const displayName = maker.name || `@${maker.username}`
  const locationText = formatLocation(maker.country, maker.state)
  const siteUrl = SITE_CONFIG.url
  const profileUrl = `${siteUrl}/makers/${maker.username}`

  const joinedDate = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(new Date(maker.createdAt))

  const makerSummary = buildMakerSummary(maker, displayName)
  const makerTopics = collectMakerTopics(maker)

  const aiPrompt = AI_PROMPTS.maker(
    displayName,
    maker.username,
    makerSummary,
    profileUrl,
    `${profileUrl}.md`
  )

  const socialUrls: Partial<Record<SocialLinkConfig["key"], string | null>> = {
    websiteUrl: maker.websiteUrl,
    githubUrl: maker.githubUrl,
    twitterUrl: maker.twitterUrl,
    linkedinUrl: maker.linkedinUrl,
  }
  const socialLinks = SOCIAL_LINK_CONFIGS.flatMap((config) => {
    const url = socialUrls[config.key]
    return url ? [{ ...config, url }] : []
  })

  const profileJsonLd = profilePageSchema({
    name: `${displayName}'s Developer Profile`,
    url: profileUrl,
    dateCreated: maker.createdAt,
    person: {
      name: displayName,
      username: maker.username,
      url: profileUrl,
      image: maker.avatarUrl,
      description: makerSummary,
      country: maker.country,
      sameAs: socialLinks.map(({ url }) => url),
      knowsAbout: makerTopics,
    },
  })

  const breadcrumbsJsonLd = breadcrumbSchema([
    { name: "Home", url: siteUrl },
    { name: "Makers", url: `${siteUrl}/makers` },
    { name: displayName, url: profileUrl },
  ])

  const faqJsonLd =
    maker.faqs.length > 0
      ? faqSchema(
          maker.faqs.map((f) => ({
            question: f.question,
            answer: f.answer,
          }))
        )
      : null

  const entitySchemas = [profileJsonLd, breadcrumbsJsonLd, faqJsonLd].filter(
    Boolean
  ) as Record<string, unknown>[]
  const unifiedJsonLd = buildEntityGraph(entitySchemas)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(unifiedJsonLd) }}
      />

      <div className="flex min-h-full flex-col bg-white">
        <PageBreadcrumb
          items={[
            { name: "Home", href: ROUTES.HOME },
            { name: "Makers", href: ROUTES.MAKERS },
            { name: `@${maker.username}` },
          ]}
        />

        <header className={makerHeader}>
          <div className={makerHeaderRow}>
            <Avatar className="size-16 border border-border sm:size-20">
              {maker.avatarUrl && (
                <AvatarImage src={maker.avatarUrl} alt={displayName} />
              )}
              <AvatarFallback className="bg-slate-900 text-lg font-bold text-white">
                {displayName.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>

            <div className="flex min-w-0 flex-col gap-2">
              <h1 className={makerName}>{displayName}</h1>
              {maker.bio && <p className={proseParagraph}>{maker.bio}</p>}
              <p className={pageHeaderMeta}>
                <span>@{maker.username}</span>
                {locationText && <span>{locationText}</span>}
                <span>Joined {joinedDate}</span>
                <span>
                  {maker.toolsCount} {maker.toolsCount === 1 ? "tool" : "tools"}
                </span>
                <span>
                  {maker.productsCount}{" "}
                  {maker.productsCount === 1 ? "product" : "products"}
                </span>
              </p>
              {socialLinks.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {socialLinks.map(({ key, url, label, title, logo }) => (
                    <a
                      key={key}
                      href={url}
                      target="_blank"
                      rel={UGC_LINK_REL}
                      className={socialIconButton}
                      title={title}
                      aria-label={label}
                    >
                      <Image
                        src={logo}
                        alt={label}
                        width={16}
                        height={16}
                        className={socialIconImage}
                      />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>

          <AskAiBar
            prompt={aiPrompt}
            label={`ASK AI ABOUT ${displayName.toUpperCase()}`}
            align="responsive"
            className="lg:max-w-80"
          />
        </header>

        {(maker.description ||
          makerTopics.length > 0 ||
          maker.tools.length > 0 ||
          maker.products.length > 0) && (
          <PageSection title="About the Maker">
            <p className={cn(proseParagraph, "whitespace-pre-wrap")}>
              {maker.description || makerSummary}
            </p>
            {makerTopics.length > 0 && (
              <div className={compareLinkList}>
                {makerTopics.map((topic) => (
                  <span key={topic} className={compareLinkPill}>
                    {topic}
                  </span>
                ))}
              </div>
            )}
          </PageSection>
        )}

        {maker.faqs.length > 0 && (
          <CategoryFaqSection
            title="Frequently Asked Questions"
            description={`Direct answers from ${displayName} regarding their stack, process, and tools.`}
            faqs={maker.faqs}
          />
        )}

        {(maker.tools.length > 0 || maker.products.length === 0) && (
          <PageSection
            title={`Submitted Developer Tools (${maker.toolsCount})`}
            description={`Infrastructure, libraries, and dev tools listed by ${displayName}.`}
            flush
          >
            {maker.tools.length > 0 ? (
              maker.tools.map((tool, index) => (
                <ToolCard key={tool.id} tool={tool} index={index} />
              ))
            ) : (
              <p className={emptyListNotice}>
                No developer tools submitted yet.
              </p>
            )}
          </PageSection>
        )}

        {(maker.products.length > 0 || maker.tools.length === 0) && (
          <PageSection
            title={`Built Products & Projects (${maker.productsCount})`}
            description={`Live web applications, software, and platforms created by ${displayName}.`}
            flush
          >
            {maker.products.length > 0 ? (
              maker.products.map((product, index) => (
                <ProductCard key={product.id} product={product} index={index} />
              ))
            ) : (
              <p className={emptyListNotice}>No products submitted yet.</p>
            )}
          </PageSection>
        )}
      </div>
    </>
  )
}
