import type { Metadata } from "next"
import Link from "next/link"
import { CheckOutcomeBadge } from "@/components/directories/check-outcome-badge"
import { CornerBrackets } from "@/components/shared/corner-brackets"
import { FramedGrid } from "@/components/shared/framed-grid"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { RelatedResources } from "@/components/shared/related-resources"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { COMPARISON_BIAS_NOTE } from "@/constants/comparisons"
import {
  PRODUCT_HUNT_ALTERNATIVES_CHECKED_ON,
  PRODUCT_HUNT_ALTERNATIVES_FAQS,
  PRODUCT_HUNT_ALTERNATIVE_GROUPS,
  PRODUCT_HUNT_COMMUNITIES,
  resolveProductHuntAlternatives,
  type ResolvedRoundupPlatform,
} from "@/constants/comparisons/roundup"
import { DIRECTORY_COPY, LINK_PATH } from "@/constants/directories"
import { ROUTES } from "@/constants/routes"
import { SITE_CONFIG } from "@/constants/site"
import { loadLatestDirectoryChecks } from "@/lib/directories/latest-checks"
import {
  breadcrumbSchema,
  buildEntityGraph,
  collectionPageSchema,
  faqSchema,
  safeJsonLd,
} from "@/lib/seo/schema"
import type { DirectoryCheck } from "@/types/directory"
import { summarizeDirectoryChecks } from "@/utils/directories/summary"
import { formatLongDate } from "@/utils/date"
import {
  bulletDot,
  bulletItem,
  bulletList,
  comparisonCategoryPill,
  comparisonH1,
  comparisonHeroWrapper,
  comparisonInlineLink,
  comparisonPageContainer,
  comparisonSectionSubtitle,
  comparisonSectionTitle,
  comparisonTableCard,
  comparisonTopLinkBar,
  comparisonTrustBar,
  dashedCellTitle,
  dashedFrame,
  dashedFrameRow,
  dashedGrid2,
  dashedGridCell,
  inlineTextLink,
  monoLabel,
  quickAnswerBlock,
  quickAnswerText,
} from "@/utils/styles"
import { NOFOLLOW_LINK_REL, getOutboundUrl } from "@/utils/urls"

export const revalidate = 3600

const PAGE_PATH = ROUTES.PRODUCTHUNT_ALTERNATIVES
const PAGE_URL = `${SITE_CONFIG.url}${PAGE_PATH}`
const PAGE_TITLE =
  "Product Hunt Alternatives (2026): 13 Launch Sites, Links Checked Weekly"
const PAGE_DESCRIPTION =
  "13 places to launch instead of, or before, Product Hunt: price, how long a free launch waits, and whether a live listing's link is dofollow, checked by machine every week."

export const metadata: Metadata = {
  title: { absolute: PAGE_TITLE },
  description: PAGE_DESCRIPTION,
  keywords: [
    "Product Hunt alternatives",
    "producthunt alternatives",
    "best Product Hunt alternatives",
    "sites like Product Hunt",
    "free product launch sites",
    "where to launch developer tools",
    "dofollow launch directories",
  ],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    type: "article",
    siteName: SITE_CONFIG.name,
    images: [
      {
        url: SITE_CONFIG.ogImageUrl,
        width: 1200,
        height: 630,
        alt: PAGE_TITLE,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [SITE_CONFIG.ogImageUrl],
  },
}

const isOwnSiteRow = (directorySlug: string) => directorySlug === "launchnests"

const PlatformRowLinks = ({
  entry,
}: {
  entry: ResolvedRoundupPlatform
}) => {
  const { directory } = entry
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
      <Link
        href={ROUTES.DIRECTORY(directory.slug)}
        className={inlineTextLink}
      >
        {directory.name} review &amp; link check →
      </Link>
      {directory.comparisonPath && (
        <Link
          href={directory.comparisonPath}
          className={comparisonInlineLink}
        >
          {directory.name} vs {SITE_CONFIG.name} →
        </Link>
      )}
      <a
        href={getOutboundUrl(directory.url)}
        target="_blank"
        rel={NOFOLLOW_LINK_REL}
        className={comparisonInlineLink}
      >
        Visit ↗
      </a>
    </div>
  )
}

const PlatformGroupCell = ({
  entry,
  check,
}: {
  entry: ResolvedRoundupPlatform
  check?: DirectoryCheck
}) => {
  const { item, directory } = entry
  return (
    <article className={dashedGridCell}>
      <div className="flex items-start justify-between gap-3 border-b border-dashed border-border pb-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            <Link
              href={ROUTES.DIRECTORY(directory.slug)}
              className="hover:text-indigo-600 hover:underline"
            >
              {directory.name}
            </Link>
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Best for: {item.bestFor}
          </p>
        </div>
        <CheckOutcomeBadge check={check} className="shrink-0" />
      </div>

      <p className="text-xs leading-relaxed text-slate-700 sm:text-sm">
        {item.verdict}
      </p>

      <dl className="grid grid-cols-1 gap-2 border-t border-dashed border-border pt-3 text-xs sm:grid-cols-3">
        <div>
          <dt className={monoLabel}>Cost</dt>
          <dd className="mt-0.5 text-slate-800">{item.cost}</dd>
        </div>
        <div>
          <dt className={monoLabel}>Free wait</dt>
          <dd className="mt-0.5 text-slate-700">{item.freeWait}</dd>
        </div>
        <div>
          <dt className={monoLabel}>Window</dt>
          <dd className="mt-0.5 text-slate-700">{item.launchWindow}</dd>
        </div>
      </dl>

      <div className="mt-auto border-t border-dashed border-border pt-3">
        <PlatformRowLinks entry={entry} />
      </div>
    </article>
  )
}

const chunkPairs = <T,>(items: readonly T[]): T[][] => {
  const pairs: T[][] = []
  for (let i = 0; i < items.length; i += 2) {
    pairs.push(items.slice(i, i + 2))
  }
  return pairs
}

const ProductHuntAlternativesPage = async () => {
  const platforms = resolveProductHuntAlternatives()
  const checks = await loadLatestDirectoryChecks()
  const platformDirectories = platforms.map(({ directory }) => directory)
  const summary = summarizeDirectoryChecks(platformDirectories, checks)
  const measuredCount = summary.dofollow + summary.nofollow

  const unifiedLd = buildEntityGraph([
    breadcrumbSchema([
      { name: "Home", url: SITE_CONFIG.url },
      { name: "Product Hunt Alternatives", url: PAGE_URL },
    ]),
    collectionPageSchema({
      name: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      url: PAGE_URL,
      dateModified:
        summary.lastCheckedAt ??
        new Date(PRODUCT_HUNT_ALTERNATIVES_CHECKED_ON),
      items: platforms.map(({ directory, item }) => ({
        name: directory.name,
        url: `${SITE_CONFIG.url}${ROUTES.DIRECTORY(directory.slug)}`,
        description: item.bestFor,
      })),
    }),
    faqSchema(PRODUCT_HUNT_ALTERNATIVES_FAQS, `${PAGE_URL}#faq`),
  ])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(unifiedLd) }}
      />

      <PageBreadcrumb
        items={[
          { name: "Home", href: ROUTES.HOME },
          { name: "Product Hunt Alternatives" },
        ]}
      />

      <div className={comparisonPageContainer}>
        <header className={comparisonHeroWrapper}>
          <p className={comparisonTopLinkBar}>
            <span>Comparing Product Hunt directly with LaunchNests?</span>
            <Link
              href={ROUTES.PRODUCTHUNT_ALTERNATIVE}
              className={comparisonInlineLink}
            >
              Product Hunt vs LaunchNests →
            </Link>
          </p>

          <span className={comparisonCategoryPill}>
            13 Launch Platforms · Weekly Link Check
          </span>

          <h1 className={comparisonH1}>{PAGE_TITLE}</h1>

          <div className={quickAnswerBlock}>
            <span className={monoLabel}>Short answer</span>
            <p className={quickAnswerText}>
              You do not have to rely on one 24-hour Product Hunt slot where an
              editorial team decides who reaches the homepage. These 13 launch
              platforms cover weekly developer boards, pre-launch waitlists, and
              permanent directories — and we run a machine check on a live
              listing from each one every week so you know whether the link is
              actually dofollow before you pay or embed a badge.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Button nativeButton={false} render={<Link href={ROUTES.SUBMIT} />}>
              Launch on LaunchNests — Free →
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link href={ROUTES.DIRECTORIES_LINK_CHECK_REPORT} />}
            >
              Weekly link check report →
            </Button>
          </div>

          <div className={comparisonTrustBar}>
            <span>
              Facts checked {formatLongDate(PRODUCT_HUNT_ALTERNATIVES_CHECKED_ON)}
            </span>
            {summary.lastCheckedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Links machine-checked{" "}
                  {formatLongDate(summary.lastCheckedAt.toISOString())}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{COMPARISON_BIAS_NOTE}</span>
          </div>
        </header>

        {/* Weekly link check lead + 13-site table */}
        <section id="weekly-link-check" className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className={comparisonSectionTitle}>
                Weekly machine link check across all 13 sites
              </h2>
              <p className={comparisonSectionSubtitle}>
                {measuredCount > 0
                  ? `${summary.dofollow} of ${measuredCount} checked launch sites returned a dofollow link on a real sample listing in our latest automated run.`
                  : "We download one live listing per directory each week and inspect the HTML link attribute."}{" "}
                Every row links to its full{" "}
                <Link href={ROUTES.DIRECTORIES} className={inlineTextLink}>
                  /directories
                </Link>{" "}
                review.
              </p>
            </div>
            <Link
              href={ROUTES.DIRECTORIES_FREE_DOFOLLOW}
              className={comparisonInlineLink}
            >
              Filter free dofollow paths →
            </Link>
          </div>

          <div className="relative">
            <CornerBrackets />
            <div className={comparisonTableCard}>
              <Table
                containerClassName="overflow-x-auto"
                className="text-xs sm:text-sm"
                aria-label="13 Product Hunt alternatives with prices, free waits, and weekly link checks"
              >
                <TableHeader className="bg-slate-50/80">
                  <TableRow className="border-b border-dashed border-border">
                    <TableHead>Platform &amp; Review</TableHead>
                    <TableHead>Group</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Free launch wait</TableHead>
                    <TableHead>Weekly link check</TableHead>
                    <TableHead>Stated free link rule</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {platforms.map((entry) => {
                    const { item, directory } = entry
                    const check = checks.get(directory.slug)
                    const groupTitle =
                      PRODUCT_HUNT_ALTERNATIVE_GROUPS.find(
                        (g) => g.id === item.group
                      )?.title ?? item.group
                    return (
                      <TableRow
                        key={directory.slug}
                        className={
                          isOwnSiteRow(directory.slug)
                            ? "border-b border-dashed border-border bg-indigo-50/20"
                            : "border-b border-dashed border-border last:border-b-0"
                        }
                      >
                        <TableCell className="min-w-44 align-top font-semibold whitespace-normal text-slate-900">
                          <div className="flex flex-col gap-1">
                            <Link
                              href={ROUTES.DIRECTORY(directory.slug)}
                              className="text-slate-900 hover:text-indigo-600 hover:underline"
                            >
                              {directory.name}
                            </Link>
                            {directory.comparisonPath && (
                              <Link
                                href={directory.comparisonPath}
                                className="text-[11px] font-normal text-slate-500 hover:text-indigo-600 hover:underline"
                              >
                                Compare vs {SITE_CONFIG.name} →
                              </Link>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="min-w-28 align-top text-xs whitespace-normal text-slate-600">
                          {groupTitle}
                        </TableCell>
                        <TableCell className="min-w-36 align-top text-xs whitespace-normal text-slate-800">
                          {item.cost}
                        </TableCell>
                        <TableCell className="min-w-40 align-top text-xs whitespace-normal text-slate-600">
                          {item.freeWait}
                        </TableCell>
                        <TableCell className="min-w-36 align-top whitespace-normal">
                          <div className="flex flex-col items-start gap-1">
                            <CheckOutcomeBadge check={check} />
                            {check?.linkPath === LINK_PATH.REDIRECT && (
                              <span className="text-[11px] text-slate-500">
                                via redirect
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="min-w-48 align-top text-xs whitespace-normal text-slate-600">
                          {directory.freeDofollowNote ??
                            directory.statedLinkPolicy ??
                            DIRECTORY_COPY.NOT_STATED}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        </section>

        {/* Grouped sections matching launch boards, pre-launch, communities, and listings that keep sending traffic */}
        {PRODUCT_HUNT_ALTERNATIVE_GROUPS.map((group) => {
          if (group.id === "communities") {
            return (
              <section
                key={group.id}
                id={group.id}
                className="flex flex-col gap-4"
              >
                <div>
                  <h2 className={comparisonSectionTitle}>{group.title}</h2>
                  <p className={comparisonSectionSubtitle}>{group.subtitle}</p>
                </div>

                <div className={dashedFrame}>
                  {PRODUCT_HUNT_COMMUNITIES.map((community) => (
                    <div key={community.name} className={dashedFrameRow}>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                          {community.name}
                        </h3>
                        <a
                          href={getOutboundUrl(community.url)}
                          target="_blank"
                          rel={NOFOLLOW_LINK_REL}
                          className={comparisonInlineLink}
                        >
                          Visit ↗
                        </a>
                      </div>
                      <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                        <strong className="font-semibold text-slate-800">
                          Best for:
                        </strong>{" "}
                        {community.bestFor}. {community.format} ({community.linkPolicy}).
                      </p>
                      {community.internalGuideHref &&
                        community.internalGuideLabel && (
                          <div className="pt-1 text-xs">
                            <Link
                              href={community.internalGuideHref}
                              className={inlineTextLink}
                            >
                              {community.internalGuideLabel}
                            </Link>
                          </div>
                        )}
                    </div>
                  ))}
                </div>
              </section>
            )
          }

          const groupPlatforms = platforms.filter(
            ({ item }) => item.group === group.id
          )
          const rowPairs = chunkPairs(groupPlatforms)

          return (
            <section
              key={group.id}
              id={group.id}
              className="flex flex-col gap-4"
            >
              <div>
                <h2 className={comparisonSectionTitle}>
                  {group.title} ({groupPlatforms.length})
                </h2>
                <p className={comparisonSectionSubtitle}>{group.subtitle}</p>
              </div>

              <div className="flex flex-col gap-4">
                {rowPairs.map((pair, idx) => (
                  <FramedGrid
                    key={`${group.id}-${idx}`}
                    className={
                      pair.length === 2 ? dashedGrid2 : "relative border border-dashed border-border bg-white"
                    }
                  >
                    {pair.map((entry) => (
                      <PlatformGroupCell
                        key={entry.directory.slug}
                        entry={entry}
                        check={checks.get(entry.directory.slug)}
                      />
                    ))}
                  </FramedGrid>
                ))}
              </div>

              {group.id === "listings-traffic" && (
                <div className={dashedFrame}>
                  <div className={dashedFrameRow}>
                    <h3 className={dashedCellTitle}>
                      Permanent software &amp; AI directories
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                      Beyond launch boards, evergreen software directories such
                      as{" "}
                      <Link
                        href={ROUTES.DIRECTORY("saashub")}
                        className={inlineTextLink}
                      >
                        SaaSHub
                      </Link>
                      ,{" "}
                      <Link
                        href={ROUTES.DIRECTORY("alternativeto")}
                        className={inlineTextLink}
                      >
                        AlternativeTo
                      </Link>
                      , and{" "}
                      <Link
                        href={ROUTES.DIRECTORY("findly-tools")}
                        className={inlineTextLink}
                      >
                        Findly.tools
                      </Link>{" "}
                      keep sending comparison traffic all year. Browse all
                      verified directories in the{" "}
                      <Link href={ROUTES.DIRECTORIES} className={inlineTextLink}>
                        launch directory database →
                      </Link>
                    </p>
                  </div>
                </div>
              )}
            </section>
          )
        })}

        {/* Sequencing recommendation */}
        <section id="launch-order" className="flex flex-col gap-4">
          <div>
            <h2 className={comparisonSectionTitle}>
              How to sequence these around Product Hunt
            </h2>
            <p className={comparisonSectionSubtitle}>
              One practical order that captures early feedback, backlinks, and
              launch-day momentum.
            </p>
          </div>
          <FramedGrid className={dashedGrid2}>
            <div className={dashedGridCell}>
              <h3 className={dashedCellTitle}>1. Pre-launch &amp; evergreen first</h3>
              <ul className={bulletList}>
                <li className={bulletItem}>
                  <span className={bulletDot} aria-hidden="true" />
                  <span>
                    Submit early to{" "}
                    <Link
                      href={ROUTES.DIRECTORY("betalist")}
                      className={inlineTextLink}
                    >
                      BetaList
                    </Link>{" "}
                    and{" "}
                    <Link
                      href={ROUTES.DIRECTORY("launching-next")}
                      className={inlineTextLink}
                    >
                      Launching Next
                    </Link>{" "}
                    if you are collecting waitlist signups.
                  </span>
                </li>
                <li className={bulletItem}>
                  <span className={bulletDot} aria-hidden="true" />
                  <span>
                    List on{" "}
                    <Link
                      href={ROUTES.DIRECTORY("launchnests")}
                      className={inlineTextLink}
                    >
                      LaunchNests
                    </Link>{" "}
                    early so your permanent page and &ldquo;Built With&rdquo;
                    tech-stack links are live before launch day.
                  </span>
                </li>
              </ul>
            </div>
            <div className={dashedGridCell}>
              <h3 className={dashedCellTitle}>2. Launch week &amp; communities</h3>
              <ul className={bulletList}>
                <li className={bulletItem}>
                  <span className={bulletDot} aria-hidden="true" />
                  <span>
                    Pair a week on{" "}
                    <Link
                      href={ROUTES.DIRECTORY("devhunt")}
                      className={inlineTextLink}
                    >
                      DevHunt
                    </Link>{" "}
                    (for developer tools) with a Show HN thread and your
                    scheduled{" "}
                    <Link
                      href={ROUTES.PRODUCTHUNT_ALTERNATIVE}
                      className={inlineTextLink}
                    >
                      Product Hunt
                    </Link>{" "}
                    day.
                  </span>
                </li>
                <li className={bulletItem}>
                  <span className={bulletDot} aria-hidden="true" />
                  <span>
                    Check{" "}
                    <Link
                      href={ROUTES.DIRECTORIES_FREE_DOFOLLOW}
                      className={inlineTextLink}
                    >
                      free dofollow directories
                    </Link>{" "}
                    before embedding any reciprocal badge.
                  </span>
                </li>
              </ul>
            </div>
          </FramedGrid>
        </section>

        {/* FAQPage block */}
        <section id="faqs" className="flex flex-col gap-4">
          <div>
            <h2 className={comparisonSectionTitle}>
              Frequently asked questions
            </h2>
            <p className={comparisonSectionSubtitle}>
              Quick answers on choosing, timing, and checking links across these
              13 launch sites.
            </p>
          </div>
          <div className={dashedFrame}>
            {PRODUCT_HUNT_ALTERNATIVES_FAQS.map((faq) => (
              <div key={faq.question} className={dashedFrameRow}>
                <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                  {faq.question}
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>

        <RelatedResources currentPath={PAGE_PATH} />
      </div>
    </>
  )
}

export default ProductHuntAlternativesPage
