import type { ReactNode } from "react"
import {
  aboutSectionTitle,
  mutedText,
  pageSectionBody,
  sectionHeaderBox,
} from "@/utils/styles"

interface PageSectionProps {
  id?: string
  title: string
  description?: ReactNode
  /** Rows, tables and lists that draw their own dashed rules run edge to edge. */
  flush?: boolean
  children: ReactNode
}

export const PageSection = ({
  id,
  title,
  description,
  flush = false,
  children,
}: PageSectionProps) => (
  <section id={id} className="flex flex-col bg-white">
    <div className={sectionHeaderBox}>
      <h2 className={aboutSectionTitle}>{title}</h2>
      {description && <p className={mutedText}>{description}</p>}
    </div>
    {flush ? children : <div className={pageSectionBody}>{children}</div>}
  </section>
)
