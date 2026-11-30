import Link from "next/link"
import { ROUTES } from "@/constants/routes"
import type { RelatedAlternativesLink } from "@/utils/alternatives"
import {
  aboutSectionBlock,
  aboutSectionTitle,
  compareLinkList,
  compareLinkPill,
} from "@/utils/styles"

export const RelatedAlternativesLinks = ({
  links,
}: {
  links: readonly RelatedAlternativesLink[]
}) =>
  links.length > 0 ? (
    <section className={aboutSectionBlock}>
      <h2 className={aboutSectionTitle}>More alternatives lists</h2>
      <ul className={compareLinkList}>
        {links.map(({ slug, subject }) => (
          <li key={slug}>
            <Link href={ROUTES.ALTERNATIVES(slug)} className={compareLinkPill}>
              {subject} alternatives
            </Link>
          </li>
        ))}
      </ul>
    </section>
  ) : null
