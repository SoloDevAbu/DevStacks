"use client"

import { CornerBrackets } from "@/components/shared/corner-brackets"
import { IntentLink } from "@/components/shared/intent-link"
import { ROUTES } from "@/constants/routes"
import {
  comparisonSectionSubtitle,
  comparisonSectionTitle,
  dashedLinkGrid,
  dashedLinkGridItem,
  dashedLinkMeta,
  dashedLinkTitle,
  sectionHeaderCtaButton,
} from "@/utils/styles"

export interface ComparisonHubLink {
  slug: string
  title: string
  verdict: string
}

interface ComparisonHubSectionProps {
  toolSlug: string
  toolName: string
  links: ComparisonHubLink[]
}

// A client component, so the page data holds each link's text once instead of its full markup.
// Titles come from the server: importing utils/tool-comparisons here would ship every comparison.
export const ComparisonHubSection = ({
  toolSlug,
  toolName,
  links,
}: ComparisonHubSectionProps) => (
  <section id={toolSlug} className="flex flex-col gap-4">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className={comparisonSectionTitle}>{toolName} comparisons</h2>
        <p className={comparisonSectionSubtitle}>
          {toolName} compared head to head with {links.length} alternatives.
        </p>
      </div>
      <IntentLink
        href={ROUTES.ALTERNATIVES(toolSlug)}
        className={sectionHeaderCtaButton}
      >
        All {toolName} alternatives{" "}
        <span className="text-slate-400" aria-hidden="true">
          →
        </span>
      </IntentLink>
    </div>
    <div className="relative">
      <CornerBrackets />
      <ul className={dashedLinkGrid}>
        {links.map(({ slug, title, verdict }) => (
          <li key={slug}>
            <IntentLink href={ROUTES.COMPARE(slug)} className={dashedLinkGridItem}>
              <span className={dashedLinkTitle}>{title} →</span>
              <span className={dashedLinkMeta}>{verdict}</span>
            </IntentLink>
          </li>
        ))}
      </ul>
    </div>
  </section>
)
