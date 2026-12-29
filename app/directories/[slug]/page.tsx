import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Button } from "@/components/ui/button"
import { CheckMethodology } from "@/components/directories/check-methodology"
import { CheckOutcomeBadge } from "@/components/directories/check-outcome-badge"
import {
  type DirectoryFact,
  DirectoryFactList,
} from "@/components/directories/directory-fact-list"
import { DashedTable } from "@/components/shared/dashed-table"
import { LinkRows } from "@/components/shared/link-rows"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { PageHeader } from "@/components/shared/page-header"
import { PageSection } from "@/components/shared/page-section"
import { UneedDecemberCallout } from "@/components/shared/uneed-december-callout"
import { getDecemberFreeSlotCallout } from "@/lib/launches/uneed-status"
import {
  DIRECTORY_CHECK_OUTCOME_META,
  DIRECTORY_COPY,
  DIRECTORY_FACTS_CHECKED_ON,
  DIRECTORY_KIND_LABELS,
  DIRECTORY_KIND_PLURAL_LABELS,
  LINK_PATH_LABELS,
} from "@/constants/directories"
import {
  LAUNCH_DIRECTORIES,
  getLaunchDirectory,
} from "@/constants/launch-directories"
import { ROUTES } from "@/constants/routes"
import { SITE_CONFIG } from "@/constants/site"
import { getDirectoryCheckHistory } from "@/db/queries/directories"
import { breadcrumbSchema, safeJsonLd } from "@/lib/seo/schema"
import { AI_PROMPTS } from "@/lib/prompts"
import { cn } from "@/lib/utils"
import type { DirectoryCheck, LaunchDirectory } from "@/types/directory"
import { NOFOLLOW_LINK_REL } from "@/utils/urls"
import { formatLongDate } from "@/utils/date"
import { describeDirectory } from "@/utils/directories/description"
import { buildFactSourcesNote } from "@/utils/fact-sources"
import {
  buildDirectoryReviewTitle,
  canonicalWithMarkdown,
  formatMetaDescription,
} from "@/utils/seo"
import {
  directoryInlineLink,
  inlineCode,
  smallTextLink,
  mutedText,
  pageHeaderMeta,
  pageRow,
  pageRowText,
  pageSectionBody,
  sectionFooterLink,
} from "@/utils/styles"

export const revalidate = 3600

interface DirectoryPageProps {
  params: Promise<{ slug: string }>
}

export const generateStaticParams = () =>
  LAUNCH_DIRECTORIES.map(({ slug }) => ({ slug }))

const pageUrl = (slug: string) => `${SITE_CONFIG.url}${ROUTES.DIRECTORY(slug)}`

const formatCheckDate = (date: Date) => formatLongDate(date.toISOString())

// The table may not exist yet while a deploy prerenders these pages, so a failed read
// renders "not checked yet" instead of failing the build.
const loadHistory = (slug: string) =>
  getDirectoryCheckHistory(slug).catch((): DirectoryCheck[] => [])

export const generateMetadata = async ({
  params,
}: DirectoryPageProps): Promise<Metadata> => {
  const directory = getLaunchDirectory((await params).slug)
  if (!directory) return {}

  const title = buildDirectoryReviewTitle(directory.name)
  const description = formatMetaDescription(describeDirectory(directory))
  const url = pageUrl(directory.slug)

  return {
    title: { absolute: title },
    description,
    alternates: canonicalWithMarkdown(url),
    openGraph: {
      title: `${title} | ${SITE_CONFIG.name}`,
      description,
      url,
      type: "article",
      siteName: SITE_CONFIG.name,
      images: [
        { url: SITE_CONFIG.ogImageUrl, width: 1200, height: 630, alt: title },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [SITE_CONFIG.ogImageUrl],
    },
  }
}

const ExternalUrl = ({ href }: { href: string }) => (
  <a
    href={href}
    target="_blank"
    rel={NOFOLLOW_LINK_REL}
    className={directoryInlineLink}
  >
    {href}
  </a>
)

const measuredFacts = (
  directory: LaunchDirectory,
  check: DirectoryCheck | undefined
): DirectoryFact[] => {
  if (!directory.sample) return []

  const { listingUrl, targetUrl, note } = directory.sample
  const facts: DirectoryFact[] = [
    { label: "Sample listing", value: <ExternalUrl href={listingUrl} /> },
    { label: "Product's site", value: <ExternalUrl href={targetUrl} /> },
  ]
  if (note) facts.push({ label: "About this listing", value: note })
  if (!check) return facts

  return [
    ...facts,
    {
      label: "Result",
      value: DIRECTORY_CHECK_OUTCOME_META[check.outcome].description,
    },
    ...(check.linkPath
      ? [
          { label: "How it links", value: LINK_PATH_LABELS[check.linkPath] },
          {
            label: "rel attribute",
            value: <code className={inlineCode}>{check.rel ?? "none"}</code>,
          },
        ]
      : []),
    { label: "Checked", value: formatCheckDate(check.checkedAt) },
  ]
}

const statedFacts = (directory: LaunchDirectory): DirectoryFact[] => [
  {
    label: "Free option",
    value: directory.freeOption ?? DIRECTORY_COPY.NOT_STATED,
  },
  {
    label: "Paid options",
    value: directory.paidOptions ?? DIRECTORY_COPY.NOT_STATED,
  },
  {
    label: "Stated link policy",
    value: directory.statedLinkPolicy ?? DIRECTORY_COPY.NOT_STATED,
  },
  {
    label: "Review time",
    value: directory.reviewTime ?? DIRECTORY_COPY.NOT_STATED,
  },
]

const HISTORY_COLUMNS = ["Checked", "Result", "rel", "HTTP status"] as const

const CheckHistory = ({ history }: { history: readonly DirectoryCheck[] }) => (
  <PageSection
    title="Check history"
    description="The most recent checks of the same sample listing, newest first."
    flush
  >
    <DashedTable
      columns={HISTORY_COLUMNS}
      rows={history.map((check) => [
        formatCheckDate(check.checkedAt),
        <CheckOutcomeBadge key="result" check={check} />,
        <code key="rel" className="font-mono">
          {check.rel ?? "–"}
        </code>,
        check.httpStatus ?? "–",
      ])}
    />
  </PageSection>
)

const DirectoryPage = async ({ params }: DirectoryPageProps) => {
  const directory = getLaunchDirectory((await params).slug)
  if (!directory) notFound()

  const [history, decemberCallout] = await Promise.all([
    loadHistory(directory.slug),
    directory.slug === "uneed"
      ? getDecemberFreeSlotCallout()
      : Promise.resolve(null),
  ])
  const factsCheckedOn = directory.factsCheckedOn ?? DIRECTORY_FACTS_CHECKED_ON
  const latest = history[0]
  const related = LAUNCH_DIRECTORIES.filter(
    ({ kind, slug }) => kind === directory.kind && slug !== directory.slug
  )
  const kindLabel = DIRECTORY_KIND_LABELS[directory.kind]

  const breadcrumbLd = breadcrumbSchema([
    { name: "Home", url: SITE_CONFIG.url },
    {
      name: "Launch Directories",
      url: `${SITE_CONFIG.url}${ROUTES.DIRECTORIES}`,
    },
    { name: directory.name, url: pageUrl(directory.slug) },
  ])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbLd) }}
      />

      <div className="flex min-h-full flex-col bg-white">
        <PageBreadcrumb
          items={[
            { name: "Home", href: ROUTES.HOME },
            { name: "Launch Directories", href: ROUTES.DIRECTORIES },
            { name: directory.name },
          ]}
        />
        <PageHeader
          heading={`${directory.name} review: pricing, dofollow link and review time`}
          description={directory.summary}
          aiPrompt={AI_PROMPTS.directory(directory.name)}
          askAiLabel={`ASK AI ABOUT ${directory.name.toUpperCase()}`}
          metrics={
            <>
              <CheckOutcomeBadge
                check={latest}
                isMeasured={Boolean(directory.sample)}
              />
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={
                  <a
                    href={directory.url}
                    target="_blank"
                    rel={NOFOLLOW_LINK_REL}
                  />
                }
              >
                Visit {directory.name} ↗
              </Button>
              <p className={pageHeaderMeta}>
                <span>{kindLabel}</span>
                <span>Facts checked {formatLongDate(factsCheckedOn)}</span>
                {latest && (
                  <span>Link checked {formatCheckDate(latest.checkedAt)}</span>
                )}
              </p>
              {directory.isOwnSite && (
                <p className={mutedText}>
                  This is our own site. It is listed and checked exactly like
                  the others.
                </p>
              )}
            </>
          }
        />

        {decemberCallout && (
          <div className={pageSectionBody}>
            <UneedDecemberCallout callout={decemberCallout} />
          </div>
        )}

        <PageSection
          title="What we measured"
          description={
            directory.sample
              ? `We download one real ${directory.name} listing about once a week and read the link it gives the product.`
              : directory.unmeasuredReason
          }
          flush
        >
          {directory.sample && (
            <DirectoryFactList facts={measuredFacts(directory, latest)} />
          )}
        </PageSection>

        <PageSection
          title={`What ${directory.name} says`}
          description={`From ${directory.name}'s own pages. Where their stated policy and our measurement differ, the listing we checked may be on a different plan, so compare both.`}
          flush
        >
          <DirectoryFactList facts={statedFacts(directory)} />
        </PageSection>

        {history.length > 0 && <CheckHistory history={history} />}

        {directory.comparisonPath && (
          <Link href={directory.comparisonPath} className={sectionFooterLink}>
            Full comparison: {SITE_CONFIG.name} vs {directory.name} →
          </Link>
        )}

        <PageSection
          id="sources"
          title="Sources"
          description={buildFactSourcesNote(directory.name, factsCheckedOn)}
          flush
        >
          <ul>
            {directory.sources.map(({ label, url }) => (
              <li key={url} className={pageRow}>
                <a
                  href={url}
                  target="_blank"
                  rel={NOFOLLOW_LINK_REL}
                  className={smallTextLink}
                >
                  {label} ↗
                </a>
                <p className={cn(pageRowText, "truncate font-mono")}>{url}</p>
              </li>
            ))}
          </ul>
        </PageSection>

        <CheckMethodology />

        {related.length > 0 && (
          <PageSection
            title={`Other ${DIRECTORY_KIND_PLURAL_LABELS[directory.kind].toLowerCase()}`}
            flush
          >
            <LinkRows
              links={related.map(({ slug, name }) => ({
                href: ROUTES.DIRECTORY(slug),
                title: name,
              }))}
            />
            <Link href={ROUTES.DIRECTORIES} className={sectionFooterLink}>
              All launch directories →
            </Link>
          </PageSection>
        )}
      </div>
    </>
  )
}

export default DirectoryPage
