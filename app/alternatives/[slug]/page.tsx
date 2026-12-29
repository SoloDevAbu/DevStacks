import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { indexingRobots } from "@/utils/indexing"
import Link from "next/link"
import { getAlternativesPageData } from "@/lib/alternatives/page-data"
import { CtaLinks } from "@/components/shared/cta-links"
import { DashedTable } from "@/components/shared/dashed-table"
import { EmptyListCta } from "@/components/shared/empty-list-cta"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { PageHeader } from "@/components/shared/page-header"
import { PageSection } from "@/components/shared/page-section"
import { ToolSummaryRow } from "@/components/shared/tool-summary-row"
import { ToolCard } from "@/components/shared/tool-card"
import { ToolComparisonLinks } from "@/components/shared/tool-comparison-links"
import { CuratedAlternativeCard } from "@/components/alternatives/curated-alternative-card"
import { RelatedAlternativesLinks } from "@/components/alternatives/related-alternatives-links"
import {
  NOFOLLOW_LINK_REL,
  getCategoryPath,
  getOutboundUrl,
  toAbsoluteUrl,
} from "@/utils/urls"
import {
  buildAlternativesFaqs,
  buildAlternativesMetaDescription,
  buildAlternativesTitle,
  formatFactsCheckedOn,
  getAlternativesSubject,
  getToolFacts,
  shortAlternativeName,
  toAbsoluteRowUrl,
} from "@/utils/alternatives"
import { buildSocialMetadata, formatMetaDescription } from "@/utils/seo"
import { getPairSlugIfCompared } from "@/utils/tool-comparisons"
import { GaAlternativeViewTracker } from "@/components/shared/ga-alternative-view-tracker"
import {
  breadcrumbSchema,
  collectionPageSchema,
  buildEntityGraph,
  faqSchema,
  safeJsonLd,
} from "@/lib/seo/schema"
import { CategoryFaqSection } from "@/components/shared/category-faqs"
import { SITE_CONFIG } from "@/constants/site"
import {
  DEFAULT_STICK_WITH,
  DEFAULT_SWITCH_WHEN,
} from "@/constants/alternatives"
import { getAlternativesStaticParams } from "@/lib/catalog/static-params"
import { ROUTES } from "@/constants/routes"
import { AI_PROMPTS } from "@/lib/prompts"
import { cn } from "@/lib/utils"
import {
  aboutSectionBlock,
  aboutSectionTitle,
  bulletDot,
  bulletItem,
  bulletList,
  categoryCountRow,
  dashedRowCell,
  dashedRowGrid,
  inlineTextLink,
  monoLabel,
  pageHeaderMeta,
  pageRow,
  pageRowText,
  pageRowTitle,
  proseParagraph,
  quickAnswerText,
  tableActionLink,
  textRowLink,
} from "@/utils/styles"

export const revalidate = 86400

const QUICK_ANSWER_PICKS = 3

const FEATURE_COLUMNS = [
  "Tool",
  "License",
  "Pricing",
  "Production Builds",
  "Upvotes",
  "Platforms",
  "Action",
] as const

const LicenseLabel = ({
  isOpenSource,
  label,
}: {
  isOpenSource: boolean
  label: string
}) => (
  <span className={cn(isOpenSource && "font-medium text-emerald-700")}>
    {label}
  </span>
)

export const generateStaticParams = getAlternativesStaticParams

type AlternativesPageProps = {
  params: Promise<{ slug: string }>
}

export const generateMetadata = async (
  props: AlternativesPageProps
): Promise<Metadata> => {
  const { slug } = await props.params
  const data = await getAlternativesPageData(slug)

  if (!data) {
    return {
      title: "Alternatives Not Found",
      robots: {
        index: false,
        follow: false,
      },
    }
  }

  const { tool, curated, rows } = data
  const currentYear = new Date().getFullYear()
  const canonicalUrl = `${SITE_CONFIG.url}/alternatives/${tool.slug}`

  const subject = getAlternativesSubject(tool.name, curated)
  const title =
    curated?.metaTitle ??
    (curated
      ? buildAlternativesTitle(subject, rows, currentYear)
      : `Top ${subject} Alternatives & Competitors (${currentYear})`)
  const description = curated?.metaDescription
    ? formatMetaDescription(curated.metaDescription)
    : curated
      ? formatMetaDescription(
          buildAlternativesMetaDescription(subject, rows, currentYear)
        )
      : formatMetaDescription(
          `Compare ${tool.name} alternatives in ${tool.category ?? "developer tools"} for ${currentYear}, ranked by community upvotes and the products built with them on ${SITE_CONFIG.name}.`
        )

  return {
    // Curated titles name the alternatives and need the whole result width, so the brand is left off.
    title: curated ? { absolute: title } : title,
    description,
    keywords: [
      `${subject} alternatives`,
      `tools like ${subject}`,
      `best ${subject} alternatives`,
      `open source ${subject} alternative`,
      `${subject} competitors`,
      ...(tool.category ? [`${tool.category} tools`] : []),
      ...SITE_CONFIG.keywords,
    ],
    alternates: { canonical: canonicalUrl },
    // Catalog siblings share one broad category, so only hand-checked lists are worth indexing.
    robots: indexingRobots(Boolean(curated)),
    ...buildSocialMetadata({
      title,
      description,
      url: canonicalUrl,
      absoluteTitle: Boolean(curated),
    }),
  }
}

const AlternativesPage = async (props: AlternativesPageProps) => {
  const { slug } = await props.params
  const data = await getAlternativesPageData(slug)

  if (!data) {
    notFound()
  }

  const {
    tool,
    curated,
    entries,
    rows,
    hasBuiltWithPage,
    relatedAlternatives,
  } = data
  const subject = getAlternativesSubject(tool.name, curated)
  const heading = curated
    ? `${rows.length} ${subject} Alternatives & Competitors`
    : `Top ${subject} Alternatives & Competitors`
  const currentYear = new Date().getFullYear()
  const pageUrl = `${SITE_CONFIG.url}/alternatives/${tool.slug}`
  const markdownTwinUrl = `${SITE_CONFIG.url}/api/md/alternatives/${tool.slug}`

  const targetFacts = getToolFacts(tool)
  const quickPick = curated?.quickPick
  const decisions = [
    {
      title: `Stick with ${tool.name} if`,
      reasons: curated?.stickWith ?? DEFAULT_STICK_WITH,
    },
    {
      title: "Consider switching to an alternative if",
      reasons: curated?.switchWhen ?? DEFAULT_SWITCH_WHEN,
    },
  ]
  const pillars = [
    {
      title: "1. Production Adoption",
      text: `${tool.name} has ${tool.buildsCount} verified indie and SaaS deployments recorded in ${SITE_CONFIG.name}. Tools with higher adoption typically offer better SDK stability and community troubleshooting.`,
    },
    {
      title: "2. Total Cost of Ownership",
      text: `Current pricing model: ${tool.pricing}. Compare usage-based vs seat-based pricing among competitors to avoid surprise billing spikes as your user base scales.`,
    },
    {
      title: "3. Deployment & Licensing",
      text: targetFacts.isOpenSource
        ? `${tool.name} is open source, allowing self-hosting and maximum code sovereignty.`
        : `${tool.name} is proprietary/managed SaaS. Check alternatives if self-hosting or data privacy compliance is non-negotiable.`,
    },
  ]

  const breadcrumbs = breadcrumbSchema([
    { name: "Home", url: SITE_CONFIG.url },
    { name: "Tools", url: `${SITE_CONFIG.url}/tools` },
    ...(tool.category
      ? [
          {
            name: tool.category,
            url: toAbsoluteUrl(getCategoryPath("tool", tool.categorySlug)),
          },
        ]
      : []),
    { name: tool.name, url: `${SITE_CONFIG.url}/tools/${tool.slug}` },
    { name: "Alternatives", url: pageUrl },
  ])

  const collectionLd = collectionPageSchema({
    name: `${heading} (${currentYear})`,
    description: curated
      ? curated.intro
      : `Developer tools listed alongside ${tool.name} on ${SITE_CONFIG.name}, ranked by production adoption and developer upvotes.`,
    url: pageUrl,
    dateModified: curated ? new Date(curated.factsCheckedOn) : undefined,
    items: rows.map((row) => ({
      name: row.name,
      url: toAbsoluteRowUrl(row),
      description: row.description,
    })),
  })

  const faqs = curated ? buildAlternativesFaqs(curated) : []

  const unifiedLd = buildEntityGraph([
    breadcrumbs,
    collectionLd,
    faqs.length > 0 ? faqSchema(faqs, `${pageUrl}#faq`) : null,
  ])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(unifiedLd) }}
      />

      <GaAlternativeViewTracker
        alternativeSlug={tool.slug}
        itemName={tool.name}
        category={tool.category}
      />

      <div className="flex min-h-full flex-col bg-white">
        <PageBreadcrumb
          items={[
            { name: "Home", href: ROUTES.HOME },
            { name: "Tools", href: ROUTES.TOOLS },
            ...(tool.category
              ? [
                  {
                    name: tool.category,
                    href: getCategoryPath("tool", tool.categorySlug),
                  },
                ]
              : []),
            { name: tool.name, href: ROUTES.TOOL(tool.slug) },
            { name: "Alternatives" },
          ]}
        />
        <PageHeader
          variant="tools"
          heading={`${heading} (${currentYear})`}
          description={
            curated
              ? `${curated.intro} License, pricing and platform facts checked on ${formatFactsCheckedOn(curated.factsCheckedOn)}.`
              : `Looking for an alternative to ${tool.name}? Compare tools and APIs in the ${tool.category ?? "Developer Tools"} category, ranked by community upvotes and the products built with them on ${SITE_CONFIG.name}.`
          }
          aiPrompt={AI_PROMPTS.alternatives(subject)}
          askAiLabel={`ASK AI ABOUT ${subject.toUpperCase()}`}
          metrics={
            <p className={pageHeaderMeta}>
              {hasBuiltWithPage && (
                <Link
                  href={ROUTES.BUILT_WITH(tool.slug)}
                  className={inlineTextLink}
                >
                  Built with {tool.name} showcase →
                </Link>
              )}
              {tool.categorySlug && (
                <Link
                  href={ROUTES.TOOL_CATEGORY(tool.categorySlug)}
                  className={inlineTextLink}
                >
                  Browse all {tool.category} tools →
                </Link>
              )}
              <a href={markdownTwinUrl} className={inlineTextLink}>
                View as Markdown
              </a>
            </p>
          }
        />

        <ToolSummaryRow tool={tool} isOpenSource={targetFacts.isOpenSource} />

        {curated && (
          <section className={aboutSectionBlock}>
            <span className={monoLabel}>
              {quickPick?.label ?? `Best ${subject} alternatives at a glance`}
            </span>
            {quickPick ? (
              <>
                {quickPick.lines.map((line) => (
                  <p key={line} className={quickAnswerText}>
                    {line}
                  </p>
                ))}
                {quickPick.links && quickPick.links.length > 0 && (
                  <p className={pageHeaderMeta}>
                    {quickPick.links.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        className={inlineTextLink}
                      >
                        {link.label}
                      </Link>
                    ))}
                  </p>
                )}
              </>
            ) : (
              <ul className={bulletList}>
                {curated.alternatives
                  .slice(0, QUICK_ANSWER_PICKS)
                  .map(({ name, bestFor }) => (
                    <li key={name} className={bulletItem}>
                      <span className={bulletDot} aria-hidden="true" />
                      <span>
                        <strong className="font-semibold text-slate-900">
                          {shortAlternativeName(name)}
                        </strong>
                        : {bestFor}
                      </span>
                    </li>
                  ))}
              </ul>
            )}
          </section>
        )}

        {curated?.pricingTable && (
          <PageSection
            title={curated.pricingTable.title}
            description={curated.pricingTable.checkedLabel}
            flush
          >
            <DashedTable
              columns={curated.pricingTable.columns.map(({ label }) => label)}
              rows={curated.pricingTable.rows.map(({ name, cells }) => [
                name,
                ...cells,
              ])}
              highlightRow={curated.pricingTable.rows.findIndex(
                ({ isCurrent }) => isCurrent
              )}
              wide
            />
          </PageSection>
        )}

        {rows.length > 0 && (
          <PageSection
            title={`Feature Comparison Matrix: ${tool.name} vs Top Alternatives`}
            flush
          >
            <DashedTable
              columns={FEATURE_COLUMNS}
              rows={[
                [
                  `${tool.name} (current)`,
                  <LicenseLabel
                    key="license"
                    isOpenSource={targetFacts.isOpenSource}
                    label={targetFacts.licenseLabel}
                  />,
                  tool.pricing,
                  `${tool.buildsCount} builds`,
                  tool.upvotesCount,
                  targetFacts.platforms,
                  <Link
                    key="action"
                    href={ROUTES.TOOL(tool.slug)}
                    className={tableActionLink}
                  >
                    Profile
                  </Link>,
                ],
                ...rows.map((row) => {
                  const compareSlug = getPairSlugIfCompared(
                    tool.slug,
                    row.toolSlug
                  )
                  const linkProps = row.isExternal
                    ? {
                        href: getOutboundUrl(row.href),
                        target: "_blank",
                        rel: NOFOLLOW_LINK_REL,
                      }
                    : { href: row.href }

                  return [
                    <Link key="name" {...linkProps} className={textRowLink}>
                      {row.name}
                    </Link>,
                    <LicenseLabel
                      key="license"
                      isOpenSource={row.isOpenSource}
                      label={row.licenseLabel}
                    />,
                    row.pricing,
                    row.buildsCount === null
                      ? "—"
                      : `${row.buildsCount} builds`,
                    row.upvotesCount ?? "—",
                    row.platforms,
                    <span key="action" className={categoryCountRow}>
                      {compareSlug && (
                        <Link
                          href={ROUTES.COMPARE(compareSlug)}
                          className={tableActionLink}
                        >
                          Compare →
                        </Link>
                      )}
                      <Link {...linkProps} className={tableActionLink}>
                        {row.isExternal ? "Website ↗" : "Explore"}
                      </Link>
                    </span>,
                  ]
                }),
              ]}
              highlightRow={0}
              wide
            />
            {curated?.tableComparisonCallout && (
              <div className={pageRow}>
                <p className={pageRowTitle}>
                  {curated.tableComparisonCallout.label}
                </p>
                <p className={pageRowText}>
                  {curated.tableComparisonCallout.summary}{" "}
                  <Link
                    href={curated.tableComparisonCallout.href}
                    className={inlineTextLink}
                  >
                    {curated.tableComparisonCallout.linkLabel}
                  </Link>
                </p>
              </div>
            )}
          </PageSection>
        )}

        {curated?.competitorVerdicts && (
          <PageSection
            title={curated.competitorVerdicts.heading}
            description={curated.competitorVerdicts.subtitle}
            flush
          >
            {curated.competitorVerdicts.items.map(({ name, verdict }) => (
              <div key={name} className={pageRow}>
                <p className={pageRowText}>
                  <strong className="font-semibold text-slate-900">
                    {name}:
                  </strong>{" "}
                  {verdict}
                </p>
              </div>
            ))}
          </PageSection>
        )}

        <ToolComparisonLinks toolSlug={tool.slug} toolName={tool.name} />

        {curated?.relatedNote && (
          <section className={aboutSectionBlock}>
            <h2 className={aboutSectionTitle}>{curated.relatedNote.heading}</h2>
            <p className={proseParagraph}>{curated.relatedNote.body}</p>
            <p className={pageHeaderMeta}>
              {curated.relatedNote.links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={inlineTextLink}
                >
                  {link.label}
                </Link>
              ))}
            </p>
          </section>
        )}

        <RelatedAlternativesLinks links={relatedAlternatives} />

        <PageSection
          title={`How to Choose Between ${tool.name} and Competitors`}
          description="Selecting developer tools requires balancing developer velocity, vendor lock-in, and infrastructure budget. Use these three evaluation pillars:"
          flush
        >
          {pillars.map(({ title, text }) => (
            <div key={title} className={pageRow}>
              <h3 className={pageRowTitle}>{title}</h3>
              <p className={pageRowText}>{text}</p>
            </div>
          ))}
          <div className={dashedRowGrid}>
            {decisions.map(({ title, reasons }) => (
              <div key={title} className={dashedRowCell}>
                <div className={cn(pageRow, "h-full")}>
                  <h3 className={pageRowTitle}>{title}</h3>
                  <ul className={bulletList}>
                    {reasons.map((reason) => (
                      <li key={reason} className={bulletItem}>
                        <span className={bulletDot} aria-hidden="true" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </PageSection>

        <PageSection
          title={`Detailed Alternative Profiles (${entries.length})`}
          flush
        >
          {entries.length > 0 ? (
            entries.map((entry, index) =>
              entry.kind === "catalog" ? (
                <ToolCard
                  key={entry.tool.id}
                  tool={entry.tool}
                  index={index}
                  showMedals={false}
                  showTrendingBadge={false}
                />
              ) : (
                <CuratedAlternativeCard
                  key={entry.curated.websiteUrl}
                  alternative={entry.curated}
                  index={index}
                />
              )
            )
          ) : (
            <EmptyListCta
              title="No direct alternatives cataloged in this category yet"
              description={`Know an alternative to ${tool.name}? Submit it to help fellow developers compare tooling options.`}
              action={{
                label: "Submit an alternative",
                href: ROUTES.SUBMIT_TOOL,
              }}
            />
          )}
        </PageSection>

        {curated && faqs.length > 0 && (
          <CategoryFaqSection
            title={`${subject} alternatives: frequently asked questions`}
            description={`Quick answers about replacing ${subject}, checked on ${formatFactsCheckedOn(curated.factsCheckedOn)}.`}
            faqs={faqs}
          />
        )}

        {curated?.closingCta && (
          <PageSection
            title={curated.closingCta.heading}
            description={curated.closingCta.description}
          >
            <CtaLinks
              primary={{
                label: curated.closingCta.buttonLabel,
                href: curated.closingCta.href,
              }}
            />
          </PageSection>
        )}
      </div>
    </>
  )
}

export default AlternativesPage
