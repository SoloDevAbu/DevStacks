"use client"

import { useState, type FormEvent } from "react"
import { CornerBrackets } from "@/components/shared/corner-brackets"
import {
  CheckStatusBadge,
  FreeToolCheckList,
} from "@/components/shared/free-tool-check-list"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useDofollowCheck } from "@/hooks/free-tools/use-free-tools"
import type { DofollowCheckerReport } from "@/types/free-tools"
import {
  comparisonTableCard,
  freeToolError,
  freeToolForm,
  freeToolReport,
  freeToolResult,
  freeToolScore,
  monoLabel,
  mutedText,
} from "@/utils/styles"

type LinkFilter = "all" | "target" | "dofollow" | "nofollow"

const DofollowReport = ({ report }: { report: DofollowCheckerReport }) => {
  const [filter, setFilter] = useState<LinkFilter>(
    report.targetDomain ? "target" : "all"
  )

  const filteredLinks = report.links.filter((link) => {
    if (filter === "target") return link.matchesTarget
    if (filter === "dofollow") return link.isDofollow
    if (filter === "nofollow") return !link.isDofollow
    return true
  })

  const headlineValue = report.targetDomain
    ? report.summary.matchingDofollowCount > 0
      ? "Dofollow"
      : report.summary.matchingLinksCount > 0
        ? "Nofollow"
        : "Not found"
    : `${report.summary.dofollowCount} / ${report.summary.totalExternalLinks}`

  const headlineLabel = report.targetDomain
    ? `Links to ${report.targetDomain}: ${report.summary.matchingDofollowCount} dofollow of ${report.summary.matchingLinksCount} found`
    : "Dofollow external links on this page"

  const filterButtons: ReadonlyArray<{ id: LinkFilter; label: string }> = [
    ...(report.targetDomain
      ? [
          {
            id: "target" as const,
            label: `Matching target (${report.summary.matchingLinksCount})`,
          },
        ]
      : []),
    { id: "all", label: `All external (${report.summary.totalExternalLinks})` },
    { id: "dofollow", label: `Dofollow (${report.summary.dofollowCount})` },
    { id: "nofollow", label: `Nofollow (${report.summary.nofollowCount})` },
  ]

  return (
    <div className={freeToolReport} aria-live="polite">
      <div className={freeToolResult}>
        <CornerBrackets />
        <p className={mutedText}>{report.url}</p>
        <p className={freeToolScore}>{headlineValue}</p>
        <p className="text-sm font-semibold text-slate-700">{headlineLabel}</p>
      </div>

      <FreeToolCheckList checks={report.checks} />

      {report.links.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={monoLabel}>External links inspected</span>
            <div className="flex flex-wrap gap-1.5">
              {filterButtons.map((btn) => (
                <Button
                  key={btn.id}
                  type="button"
                  size="sm"
                  variant={filter === btn.id ? "default" : "outline"}
                  onClick={() => setFilter(btn.id)}
                  className="text-xs"
                >
                  {btn.label}
                </Button>
              ))}
            </div>
          </div>

          <div className={comparisonTableCard}>
            <Table
              containerClassName="overflow-x-auto"
              aria-label="Inspected external links"
              className="text-xs"
            >
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead>Destination URL</TableHead>
                  <TableHead>Anchor text</TableHead>
                  <TableHead>rel attribute</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLinks.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="py-6 text-center text-slate-500"
                    >
                      No links match the selected filter.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredLinks.map((link, index) => (
                    <TableRow
                      key={`${link.href}-${link.rel ?? ""}-${index}`}
                      className={
                        link.matchesTarget ? "bg-blue-50/30" : undefined
                      }
                    >
                      <TableCell className="max-w-xs font-mono break-all whitespace-normal text-slate-900">
                        {link.href}
                      </TableCell>
                      <TableCell className="max-w-44 whitespace-normal text-slate-700">
                        {link.anchorText}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {link.rel ? (
                          <Badge variant="outline" className="font-mono text-[11px]">
                            {link.rel}
                          </Badge>
                        ) : (
                          <span className={mutedText}>none</span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <CheckStatusBadge
                          status={link.isDofollow ? "pass" : "warn"}
                          label={link.isDofollow ? "Dofollow" : "Nofollow"}
                        />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  )
}

export const DofollowChecker = () => {
  const [url, setUrl] = useState("")
  const [targetUrl, setTargetUrl] = useState("")
  const { mutate, data, error, isPending } = useDofollowCheck()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!url.trim()) return
    mutate({
      url: url.trim(),
      targetUrl: targetUrl.trim() || undefined,
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleSubmit} className={freeToolForm}>
        <Field className="flex-1">
          <FieldLabel htmlFor="dofollow-page-url" className="sr-only">
            Page URL to inspect
          </FieldLabel>
          <Input
            id="dofollow-page-url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://example.com/listing-page"
            autoComplete="off"
            inputMode="url"
            required
          />
        </Field>
        <Field className="sm:w-56">
          <FieldLabel htmlFor="dofollow-target-url" className="sr-only">
            Target domain (optional)
          </FieldLabel>
          <Input
            id="dofollow-target-url"
            value={targetUrl}
            onChange={(event) => setTargetUrl(event.target.value)}
            placeholder="Target domain (optional)"
            autoComplete="off"
            inputMode="url"
          />
        </Field>
        <Button type="submit" disabled={isPending} className="sm:w-32">
          {isPending && <Spinner />}
          Check links
        </Button>
      </form>

      {error && (
        <p role="alert" className={freeToolError}>
          {error.message}
        </p>
      )}
      {data && <DofollowReport key={data.checkedAt} report={data} />}
    </div>
  )
}
