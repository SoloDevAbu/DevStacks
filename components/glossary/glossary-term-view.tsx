import Link from "next/link"
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb"
import { PageHeader } from "@/components/shared/page-header"
import { CategoryFaqSection } from "@/components/shared/category-faqs"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { GLOSSARY_UPDATED_ON } from "@/constants/glossary"
import { ROUTES } from "@/constants/routes"
import { SITE_CONFIG } from "@/constants/site"
import type { GlossarySection, GlossaryTerm } from "@/types/glossary"
import { formatFactsCheckedOn } from "@/utils/alternatives"
import { buildGlossaryQuestion } from "@/utils/glossary"
import {
  aboutSectionBlock,
  aboutSectionTitle,
  compareLinkList,
  compareLinkPill,
  comparisonTableCard,
  bulletDot,
  bulletItem,
  bulletList,
  freeToolCodeBlock,
  monoLabel,
  proseParagraph,
  quickAnswerBlock,
  quickAnswerText,
} from "@/utils/styles"

interface GlossaryTermViewProps {
  term: GlossaryTerm
  categoryLabel: string
  related: readonly GlossaryTerm[]
  extraSections?: readonly GlossarySection[]
}

export const GlossaryTermView = ({
  term,
  categoryLabel,
  related,
  extraSections = [],
}: GlossaryTermViewProps) => {
  const sections = [...(term.sections ?? []), ...extraSections]

  return (
    <div className="flex min-h-full flex-col bg-white">
      <PageBreadcrumb
        items={[
          { name: "Home", href: ROUTES.HOME },
          { name: "Glossary", href: ROUTES.GLOSSARY },
          { name: term.term },
        ]}
      />
      <PageHeader
        heading={buildGlossaryQuestion(term)}
        description={`${term.shortDefinition} ${categoryLabel} glossary, updated ${formatFactsCheckedOn(GLOSSARY_UPDATED_ON)}.`}
      />

      {term.openingHtmlSnippet && (
        <section className={aboutSectionBlock}>
          <div className={quickAnswerBlock}>
            <span className={monoLabel}>Quick answer</span>
            <p className={quickAnswerText}>{term.shortDefinition}</p>
          </div>
          <pre className={freeToolCodeBlock}>
            <code>{term.openingHtmlSnippet}</code>
          </pre>
        </section>
      )}

      {term.comparisonTable && (
        <section className={aboutSectionBlock}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className={aboutSectionTitle}>{term.comparisonTable.title}</h2>
            <span className={monoLabel}>
              {term.comparisonTable.checkedLabel}
            </span>
          </div>
          <div className={comparisonTableCard}>
            <Table
              containerClassName="overflow-x-auto"
              aria-label={term.comparisonTable.title}
              className="text-xs"
            >
              <TableHeader className="bg-slate-50">
                <TableRow>
                  {term.comparisonTable.columns.map((column) => (
                    <TableHead key={column}>{column}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {term.comparisonTable.rows.map((cells, rowIdx) => (
                  <TableRow key={`${cells[0]}-${rowIdx}`}>
                    {cells.map((cell, cellIdx) => (
                      <TableCell
                        key={`${rowIdx}-${cellIdx}`}
                        className={`min-w-40 align-top whitespace-normal ${
                          cellIdx === 0
                            ? "min-w-32 font-semibold text-slate-900"
                            : "text-slate-700"
                        }`}
                      >
                        {cell}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      )}

      <section className={aboutSectionBlock}>
        <h2 className={aboutSectionTitle}>{term.term} definition</h2>
        {term.definition.map((paragraph) => (
          <p key={paragraph} className={proseParagraph}>
            {paragraph}
          </p>
        ))}
        {term.aliases.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-xs font-semibold text-slate-500">
              Also known as
            </span>
            {term.aliases.map((alias) => (
              <Badge key={alias} variant="outline" className="text-[11px]">
                {alias}
              </Badge>
            ))}
          </div>
        )}
      </section>

      {sections.map((section) => (
        <section key={section.heading} className={aboutSectionBlock}>
          <h2 className={aboutSectionTitle}>{section.heading}</h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph} className={proseParagraph}>
              {paragraph}
            </p>
          ))}
          {section.codeBlocks && section.codeBlocks.length > 0 && (
            <div className="flex flex-col gap-3 pt-1">
              {section.codeBlocks.map(({ label, code }) => (
                <div key={code} className="flex flex-col gap-1.5">
                  {label && <span className={monoLabel}>{label}</span>}
                  <pre className={freeToolCodeBlock}>
                    <code>{code}</code>
                  </pre>
                </div>
              ))}
            </div>
          )}
          {section.links && section.links.length > 0 && (
            <ul className={compareLinkList}>
              {section.links.map(({ label, href }) => (
                <li key={href}>
                  <Link href={href} className={compareLinkPill}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}

    <section className={aboutSectionBlock}>
      <h2 className={aboutSectionTitle}>
        Why {term.term} {term.plural ? "matter" : "matters"}
      </h2>
      <ul className={bulletList}>
        {term.whyItMatters.map((point) => (
          <li key={point} className={bulletItem}>
            <span className={bulletDot} aria-hidden="true" />
            <span>{point}</span>
          </li>
        ))}
      </ul>
    </section>

    <section className={aboutSectionBlock}>
      <h2 className={aboutSectionTitle}>
        {term.term} on {SITE_CONFIG.name}
      </h2>
      <p className={proseParagraph}>{term.onLaunchNests}</p>
      {term.relatedLinks.length > 0 && (
        <ul className={compareLinkList}>
          {term.relatedLinks.map(({ label, href }) => (
            <li key={href}>
              <Link href={href} className={compareLinkPill}>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>

    {related.length > 0 && (
      <section className={aboutSectionBlock}>
        <h2 className={aboutSectionTitle}>Related terms</h2>
        <ul className={compareLinkList}>
          {related.map((item) => (
            <li key={item.slug}>
              <Link
                href={ROUTES.GLOSSARY_TERM(item.slug)}
                className={compareLinkPill}
              >
                {item.term}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    )}

    <CategoryFaqSection
      title={`${term.term}: frequently asked questions`}
      description={`Common questions about ${term.term}.`}
      faqs={[...term.faqs]}
    />
  </div>
  )
}
