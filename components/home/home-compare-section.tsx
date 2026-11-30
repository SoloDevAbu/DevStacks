import Link from "next/link"
import { SectionHeader } from "@/components/shared/section-header"
import { getCuratedAlternatives } from "@/constants/alternatives"
import {
  HOME_FEATURED_ALTERNATIVES,
  HOME_FEATURED_COMPARISONS,
} from "@/constants/home"
import { ROUTES } from "@/constants/routes"
import { getAlternativesSubject } from "@/utils/alternatives"
import { getComparisonTitle, getToolComparison } from "@/utils/tool-comparisons"
import {
  aboutSectionBlock,
  compareLinkList,
  compareLinkPill,
  monoLabel,
  smallTextLink,
} from "@/utils/styles"

const alternativesLinks = HOME_FEATURED_ALTERNATIVES.flatMap((slug) => {
  const curated = getCuratedAlternatives(slug)
  return curated
    ? [
        {
          href: ROUTES.ALTERNATIVES(slug),
          label: `${getAlternativesSubject(curated.toolName, curated)} alternatives`,
        },
      ]
    : []
})

const comparisonLinks = HOME_FEATURED_COMPARISONS.flatMap((slug) => {
  const lookup = getToolComparison(slug)
  return lookup?.kind === "found"
    ? [
        {
          href: ROUTES.COMPARE(slug),
          label: getComparisonTitle(lookup.comparison),
        },
      ]
    : []
})

const LINK_GROUPS = [
  { label: "Alternatives", links: alternativesLinks },
  { label: "Head-to-head", links: comparisonLinks },
] as const

export const HomeCompareSection = () => (
  <section className="flex w-full flex-col">
    <SectionHeader
      title="Compare developer tools"
      viewAllText="All comparisons"
      viewAllHref={ROUTES.COMPARE_HUB}
    />
    {LINK_GROUPS.map(({ label, links }) => (
      <div key={label} className={aboutSectionBlock}>
        <span className={monoLabel}>{label}</span>
        <ul className={compareLinkList}>
          {links.map(({ href, label: linkLabel }) => (
            <li key={href}>
              <Link href={href} className={compareLinkPill}>
                {linkLabel}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    ))}
    <div className={aboutSectionBlock}>
      <Link href={ROUTES.ALTERNATIVES_HUB} className={smallTextLink}>
        Browse every alternatives list →
      </Link>
    </div>
  </section>
)
