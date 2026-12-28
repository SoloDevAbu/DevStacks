import Link from "next/link"
import {
  dashedLinkMeta,
  dashedLinkTitle,
  dashedRowCell,
  dashedRowGrid,
  dashedRowItem,
} from "@/utils/styles"

interface LinkRow {
  href: string
  title: string
  description?: string
}

export const LinkRows = ({ links }: { links: readonly LinkRow[] }) => (
  <ul className={dashedRowGrid}>
    {links.map(({ href, title, description }) => (
      <li key={href} className={dashedRowCell}>
        <Link href={href} className={dashedRowItem}>
          <span className={dashedLinkTitle}>{title}</span>
          {description && <span className={dashedLinkMeta}>{description}</span>}
        </Link>
      </li>
    ))}
  </ul>
)
